import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import {
  getCategories,
  getProducts,
  getProductBySlug,
  getProductById,
  getCartWithItems,
  addToCart,
  updateCartItemQuantity,
  removeFromCart,
  clearCart,
  createOrder,
  getOrdersByUser,
  getOrderWithItems,
  getReviewsByProduct,
  addReview,
  seedCategoriesIfEmpty,
  seedProductsIfEmpty,
  createProduct,
  updateProductImage,
  adminContarProdutos,
  adminContarPedidos,
  adminContarUsuarios,
  adminUltimosPedidos,
  adminProdutosEstoqueBaixo,
  adminListarTodosProdutos,
  atualizarProduto,
  excluirOuDesativarProduto,
  adminListarTodosPedidos,
  atualizarStatusPedido,
  adminListarUsuarios,
  definirPapelUsuario,
} from "./db";
import { notifyOwner } from "./_core/notification";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";
import { calcularParcelamentoPreco } from "./parcelamento";

function tratarErroNegocio(erro: unknown): never {
  const mensagem =
    erro instanceof Error ? erro.message : "Não foi possível concluir a operação";
  throw new TRPCError({ code: "BAD_REQUEST", message: mensagem });
}

function tratarErroBanco(erro: unknown): never {
  console.error("[DB]", erro);
  throw new TRPCError({
    code: "INTERNAL_SERVER_ERROR",
    message: "Erro ao acessar o banco de dados. Tente novamente.",
  });
}

const statusPedidoEnum = z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]);

/** Campos comuns para criar/atualizar produto no painel admin */
const schemaProdutoAdmin = z.object({
  categoryId: z.number(),
  name: z.string().min(1, "Informe o nome do produto"),
  slug: z.string().min(1, "Informe o slug (URL)"),
  description: z.string().optional(),
  price: z.string().refine(
    (s) => !Number.isNaN(parseFloat(s)) && parseFloat(s) > 0,
    "O preço deve ser maior que zero"
  ),
  stock: z.number().int().min(0, "Estoque não pode ser negativo"),
  brand: z.string().optional(),
  model: z.string().optional(),
  storage: z.string().optional(),
  ram: z.string().optional(),
  color: z.string().optional(),
  discount: z.number().min(0).max(100).default(0),
  imageUrl: z.string().optional(),
  isActive: z.boolean().optional(),
});

// ─── Products Router ──────────────────────────────────────────────────────────
const productsRouter = router({
  seed: publicProcedure.mutation(async () => {
    await seedCategoriesIfEmpty();
    await seedProductsIfEmpty();
    return { success: true };
  }),

  categories: publicProcedure.query(async () => {
    return getCategories();
  }),

  list: publicProcedure
    .input(
      z
        .object({
          category: z.string().optional(),
          pagina: z.number().min(1).default(1),
          tamanhoPagina: z.number().min(1).max(12).default(12),
          ordenarPreco: z.enum(["recentes", "menor", "maior"]).default("recentes"),
          busca: z.string().optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      try {
        return await getProducts({
          categoriaSlug: input?.category,
          pagina: input?.pagina,
          tamanhoPagina: input?.tamanhoPagina,
          ordenarPreco: input?.ordenarPreco,
          termoBusca: input?.busca,
        });
      } catch (e) {
        tratarErroBanco(e);
      }
    }),

  detail: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const product = await getProductBySlug(input.slug);
      if (!product) throw new TRPCError({ code: "NOT_FOUND", message: "Produto não encontrado" });
      return product;
    }),

  reviews: publicProcedure
    .input(z.object({ productId: z.number() }))
    .query(async ({ input }) => {
      return getReviewsByProduct(input.productId);
    }),

  addReview: protectedProcedure
    .input(
      z.object({
        productId: z.number(),
        rating: z.number().min(1).max(5),
        comment: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await addReview({
        productId: input.productId,
        userId: ctx.user.id,
        rating: input.rating,
        comment: input.comment,
      });
      return { success: true };
    }),

});

// ─── Cart Router ──────────────────────────────────────────────────────────────
const cartRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    return getCartWithItems(ctx.user.id);
  }),

  add: protectedProcedure
    .input(
      z.object({
        productId: z.number(),
        quantity: z.number().min(1).max(100).default(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        await addToCart(ctx.user.id, input.productId, input.quantity);
        return { success: true };
      } catch (e) {
        tratarErroNegocio(e);
      }
    }),

  updateQuantity: protectedProcedure
    .input(
      z.object({
        cartItemId: z.number(),
        quantity: z.number().min(0).max(100),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        await updateCartItemQuantity(input.cartItemId, input.quantity, ctx.user.id);
        return { success: true };
      } catch (e) {
        tratarErroNegocio(e);
      }
    }),

  remove: protectedProcedure
    .input(z.object({ cartItemId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      try {
        await removeFromCart(input.cartItemId, ctx.user.id);
        return { success: true };
      } catch (e) {
        tratarErroNegocio(e);
      }
    }),

  clear: protectedProcedure.mutation(async ({ ctx }) => {
    await clearCart(ctx.user.id);
    return { success: true };
  }),
});

// ─── Orders Router ────────────────────────────────────────────────────────────
const ordersRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        installments: z.number().min(1).max(12),
        paymentMethod: z.string().default("credit_card"),
        deliveryAddress: z
          .string()
          .trim()
          .min(10, "Informe o endereço completo para entrega (mínimo 10 caracteres)"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const { items } = await getCartWithItems(ctx.user.id);
        if (!items.length) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Carrinho vazio" });
        }

        const total = items.reduce(
          (acc, item) => acc + parseFloat(item.product.price) * item.quantity,
          0
        );

        const parcelas =
          input.paymentMethod === "credit_card" ? input.installments : 1;
        const { totalComJuros, valorParcela } = calcularParcelamentoPreco(total, parcelas);

        const order = await createOrder({
          userId: ctx.user.id,
          totalAmount: totalComJuros.toFixed(2),
          installments: parcelas,
          installmentValue: valorParcela.toFixed(2),
          paymentMethod: input.paymentMethod,
          customerName: ctx.user.name ?? undefined,
          customerEmail: ctx.user.email ?? undefined,
          deliveryAddress: input.deliveryAddress,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.product.price,
          })),
        });

        await clearCart(ctx.user.id);

        const itemList = items
          .map((i) => `• ${i.product.name} x${i.quantity} — R$ ${i.product.price}`)
          .join("\n");
        try {
          await notifyOwner({
            title: `🛒 Novo Pedido #${order?.id}`,
            content: `Cliente: ${ctx.user.name ?? ctx.user.email}\nEntrega: ${input.deliveryAddress}\nTotal: R$ ${totalComJuros.toFixed(2)} em ${parcelas}x de R$ ${valorParcela.toFixed(2)}\n\nItens:\n${itemList}`,
          });
        } catch (e) {
          console.warn("[Pedido] Notificação ao dono não enviada:", e);
        }

        return { success: true, orderId: order?.id };
      } catch (e) {
        if (e instanceof TRPCError) throw e;
        tratarErroBanco(e);
      }
    }),

  list: protectedProcedure.query(async ({ ctx }) => {
    return getOrdersByUser(ctx.user.id);
  }),

  detail: protectedProcedure
    .input(z.object({ orderId: z.number() }))
    .query(async ({ ctx, input }) => {
      const result = await getOrderWithItems(input.orderId);
      if (!result) throw new TRPCError({ code: "NOT_FOUND" });
      if (result.order.userId !== ctx.user.id && ctx.user.role !== "admin")
        throw new TRPCError({ code: "FORBIDDEN" });
      return result;
    }),
});

// ─── Painel administrativo (somente role admin) ──────────────────────────────
const adminRouter = router({
  dashboard: adminProcedure.query(async () => {
    try {
      const [
        totalProdutos,
        totalPedidos,
        totalUsuarios,
        ultimosPedidos,
        produtosEstoqueBaixo,
      ] = await Promise.all([
        adminContarProdutos(),
        adminContarPedidos(),
        adminContarUsuarios(),
        adminUltimosPedidos(5),
        adminProdutosEstoqueBaixo(10),
      ]);
      return {
        totalProdutos,
        totalPedidos,
        totalUsuarios,
        ultimosPedidos,
        produtosEstoqueBaixo,
      };
    } catch (e) {
      tratarErroBanco(e);
    }
  }),

  produtosListar: adminProcedure.query(async () => {
    try {
      return await adminListarTodosProdutos();
    } catch (e) {
      tratarErroBanco(e);
    }
  }),

  produtoPorId: adminProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const p = await getProductById(input.id);
      if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "Produto não encontrado" });
      return p;
    }),

  produtoCriar: adminProcedure.input(schemaProdutoAdmin).mutation(async ({ input }) => {
    try {
      const duplicado = await getProductBySlug(input.slug);
      if (duplicado) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Já existe um produto com este slug.",
        });
      }
      const productId = await createProduct({
        ...input,
        isActive: input.isActive ?? true,
      });
      return { success: true, productId };
    } catch (e) {
      if (e instanceof TRPCError) throw e;
      tratarErroBanco(e);
    }
  }),

  produtoAtualizar: adminProcedure
    .input(schemaProdutoAdmin.extend({ id: z.number() }))
    .mutation(async ({ input }) => {
      try {
        const { id, ...campos } = input;
        const atual = await getProductById(id);
        if (!atual) throw new TRPCError({ code: "NOT_FOUND", message: "Produto não encontrado" });
        if (campos.slug !== atual.slug) {
          const duplicado = await getProductBySlug(campos.slug);
          if (duplicado && duplicado.id !== id) {
            throw new TRPCError({
              code: "CONFLICT",
              message: "Já existe outro produto com este slug.",
            });
          }
        }
        await atualizarProduto(id, campos);
        return { success: true };
      } catch (e) {
        if (e instanceof TRPCError) throw e;
        tratarErroBanco(e);
      }
    }),

  produtoExcluir: adminProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      try {
        const modo = await excluirOuDesativarProduto(input.id);
        return {
          success: true,
          modo: modo === "deleted" ? "removido" : "desativado",
        };
      } catch (e) {
        tratarErroNegocio(e);
      }
    }),

  produtoUploadImagem: adminProcedure
    .input(
      z.object({
        productId: z.number(),
        base64: z.string(),
        mimeType: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const buffer = Buffer.from(input.base64, "base64");
        const ext = input.mimeType.split("/")[1] ?? "jpg";
        const key = `products/${input.productId}-${nanoid(8)}.${ext}`;
        const { url } = await storagePut(key, buffer, input.mimeType);
        await updateProductImage(input.productId, url);
        return { url };
      } catch (e) {
        tratarErroBanco(e);
      }
    }),

  pedidosListar: adminProcedure
    .input(z.object({ status: statusPedidoEnum.optional() }).optional())
    .query(async ({ input }) => {
      try {
        return await adminListarTodosPedidos(input?.status);
      } catch (e) {
        tratarErroBanco(e);
      }
    }),

  pedidoAtualizarStatus: adminProcedure
    .input(
      z.object({
        orderId: z.number(),
        status: statusPedidoEnum,
      })
    )
    .mutation(async ({ input }) => {
      try {
        await atualizarStatusPedido(input.orderId, input.status);
        return { success: true };
      } catch (e) {
        tratarErroBanco(e);
      }
    }),

  usuariosListar: adminProcedure.query(async () => {
    try {
      return await adminListarUsuarios();
    } catch (e) {
      tratarErroBanco(e);
    }
  }),

  usuarioDefinirPapel: adminProcedure
    .input(
      z.object({
        userId: z.number(),
        role: z.enum(["user", "admin"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        await definirPapelUsuario(input.userId, input.role, ctx.user.id);
        return { success: true };
      } catch (e) {
        tratarErroNegocio(e);
      }
    }),
});

// ─── Installments Calculator ──────────────────────────────────────────────────
const installmentsRouter = router({
  calculate: publicProcedure
    .input(z.object({ total: z.number().min(0) }))
    .query(({ input }) => {
      const opcoes: {
        installments: number;
        installmentValue: number;
        totalAmount: number;
        hasInterest: boolean;
        label: string;
      }[] = [];
      for (let n = 1; n <= 12; n++) {
        const { totalComJuros, valorParcela, temJuros } = calcularParcelamentoPreco(
          input.total,
          n
        );
        opcoes.push({
          installments: n,
          installmentValue: parseFloat(valorParcela.toFixed(2)),
          totalAmount: parseFloat(totalComJuros.toFixed(2)),
          hasInterest: temJuros,
          label:
            n === 1
              ? `À vista — R$ ${totalComJuros.toFixed(2)}`
              : `${n}x de R$ ${valorParcela.toFixed(2)} (total R$ ${totalComJuros.toFixed(2)})`,
        });
      }
      return opcoes;
    }),
});

// ─── App Router ───────────────────────────────────────────────────────────────
export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  products: productsRouter,
  cart: cartRouter,
  orders: ordersRouter,
  installments: installmentsRouter,
  admin: adminRouter,
});

export type AppRouter = typeof appRouter;

import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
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

  // Admin: create product
  create: protectedProcedure
    .input(
      z.object({
        categoryId: z.number(),
        name: z.string(),
        slug: z.string(),
        description: z.string().optional(),
        price: z.string(),
        stock: z.number().default(0),
        brand: z.string().optional(),
        model: z.string().optional(),
        storage: z.string().optional(),
        ram: z.string().optional(),
        color: z.string().optional(),
        discount: z.number().default(0),
        imageUrl: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "admin")
        throw new TRPCError({ code: "FORBIDDEN", message: "Apenas administradores" });
      await createProduct(input);
      return { success: true };
    }),

  // Upload image
  uploadImage: protectedProcedure
    .input(
      z.object({
        productId: z.number(),
        base64: z.string(),
        mimeType: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "admin")
        throw new TRPCError({ code: "FORBIDDEN", message: "Apenas administradores" });
      const buffer = Buffer.from(input.base64, "base64");
      const ext = input.mimeType.split("/")[1] ?? "jpg";
      const key = `products/${input.productId}-${nanoid(8)}.${ext}`;
      const { url } = await storagePut(key, buffer, input.mimeType);
      await updateProductImage(input.productId, url);
      return { url };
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
});

export type AppRouter = typeof appRouter;

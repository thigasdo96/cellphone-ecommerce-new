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
    .input(z.object({ category: z.string().optional() }).optional())
    .query(async ({ input }) => {
      return getProducts(input?.category);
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
    .input(z.object({ productId: z.number(), quantity: z.number().min(1).default(1) }))
    .mutation(async ({ ctx, input }) => {
      await addToCart(ctx.user.id, input.productId, input.quantity);
      return { success: true };
    }),

  updateQuantity: protectedProcedure
    .input(z.object({ cartItemId: z.number(), quantity: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await updateCartItemQuantity(input.cartItemId, input.quantity);
      return { success: true };
    }),

  remove: protectedProcedure
    .input(z.object({ cartItemId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await removeFromCart(input.cartItemId);
      return { success: true };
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
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { items } = await getCartWithItems(ctx.user.id);
      if (!items.length)
        throw new TRPCError({ code: "BAD_REQUEST", message: "Carrinho vazio" });

      const total = items.reduce(
        (acc, item) => acc + parseFloat(item.product.price) * item.quantity,
        0
      );

      // Juros: 0% à vista, 1.99% ao mês parcelado
      const interestRate = input.installments === 1 ? 0 : 0.0199;
      const totalWithInterest =
        input.installments === 1
          ? total
          : total * Math.pow(1 + interestRate, input.installments);
      const installmentValue = totalWithInterest / input.installments;

      const order = await createOrder({
        userId: ctx.user.id,
        totalAmount: totalWithInterest.toFixed(2),
        installments: input.installments,
        installmentValue: installmentValue.toFixed(2),
        paymentMethod: input.paymentMethod,
        customerName: ctx.user.name ?? undefined,
        customerEmail: ctx.user.email ?? undefined,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.product.price,
        })),
      });

      // Clear cart after order
      await clearCart(ctx.user.id);

      // Notify owner
      const itemList = items
        .map((i) => `• ${i.product.name} x${i.quantity} — R$ ${i.product.price}`)
        .join("\n");
      await notifyOwner({
        title: `🛒 Novo Pedido #${order?.id}`,
        content: `Cliente: ${ctx.user.name ?? ctx.user.email}\nTotal: R$ ${totalWithInterest.toFixed(2)} em ${input.installments}x de R$ ${installmentValue.toFixed(2)}\n\nItens:\n${itemList}`,
      });

      return { success: true, orderId: order?.id };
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
    .input(z.object({ total: z.number() }))
    .query(({ input }) => {
      const options = [];
      for (let n = 1; n <= 12; n++) {
        const rate = n === 1 ? 0 : 0.0199;
        const totalWithInterest =
          n === 1 ? input.total : input.total * Math.pow(1 + rate, n);
        const installmentValue = totalWithInterest / n;
        options.push({
          installments: n,
          installmentValue: parseFloat(installmentValue.toFixed(2)),
          totalAmount: parseFloat(totalWithInterest.toFixed(2)),
          hasInterest: n > 1,
          label:
            n === 1
              ? `À vista — R$ ${totalWithInterest.toFixed(2)}`
              : `${n}x de R$ ${installmentValue.toFixed(2)} (total R$ ${totalWithInterest.toFixed(2)})`,
        });
      }
      return options;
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

import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock DB helpers
vi.mock("./db", () => ({
  getCategories: vi.fn().mockResolvedValue([
    { id: 1, name: "Apple", slug: "apple", createdAt: new Date() },
    { id: 2, name: "Xiaomi", slug: "xiaomi", createdAt: new Date() },
  ]),
  getProducts: vi.fn().mockResolvedValue({
    produtos: [
      {
        id: 1,
        categoryId: 1,
        name: "iPhone 15 Pro Max",
        slug: "iphone-15-pro-max",
        description: "Flagship Apple",
        price: "9999.99",
        stock: 10,
        imageUrl: null,
        brand: "Apple",
        model: "iPhone 15 Pro Max",
        storage: "256GB",
        ram: "8GB",
        color: "Titânio",
        isActive: true,
        discount: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    total: 1,
    pagina: 1,
    tamanhoPagina: 12,
    totalPaginas: 1,
  }),
  getProductBySlug: vi.fn().mockImplementation(async (slug: string) => {
    if (slug === "iphone-15-pro-max") {
      return {
        id: 1,
        categoryId: 1,
        name: "iPhone 15 Pro Max",
        slug: "iphone-15-pro-max",
        description: "Flagship Apple",
        price: "9999.99",
        stock: 10,
        imageUrl: null,
        brand: "Apple",
        model: "iPhone 15 Pro Max",
        storage: "256GB",
        ram: "8GB",
        color: "Titânio",
        isActive: true,
        discount: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    }
    return undefined;
  }),
  getProductById: vi.fn().mockResolvedValue(null),
  getReviewsByProduct: vi.fn().mockResolvedValue([]),
  addReview: vi.fn().mockResolvedValue(undefined),
  seedCategoriesIfEmpty: vi.fn().mockResolvedValue(undefined),
  seedProductsIfEmpty: vi.fn().mockResolvedValue(undefined),
  createProduct: vi.fn().mockResolvedValue(undefined),
  updateProductImage: vi.fn().mockResolvedValue(undefined),
  getCartWithItems: vi.fn().mockResolvedValue({ cart: { id: 1, userId: 1 }, items: [] }),
  itemCarrinhoDoUsuario: vi.fn().mockResolvedValue(true),
  addToCart: vi.fn().mockResolvedValue(undefined),
  updateCartItemQuantity: vi.fn().mockResolvedValue(undefined),
  removeFromCart: vi.fn().mockResolvedValue(undefined),
  clearCart: vi.fn().mockResolvedValue(undefined),
  createOrder: vi.fn().mockResolvedValue({ id: 42 }),
  getOrdersByUser: vi.fn().mockResolvedValue([]),
  getOrderWithItems: vi.fn().mockResolvedValue(null),
}));

vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

vi.mock("./storage", () => ({
  storagePut: vi.fn().mockResolvedValue({ key: "test", url: "https://cdn.example.com/test.jpg" }),
}));

function createPublicCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

function createUserCtx(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-user",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "oauth",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

describe("products.categories", () => {
  it("returns list of categories", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.products.categories();
    expect(result).toHaveLength(2);
    expect(result[0]?.name).toBe("Apple");
  });
});

describe("products.list", () => {
  it("returns products list", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.products.list({});
    expect(result.produtos).toHaveLength(1);
    expect(result.produtos[0]?.name).toBe("iPhone 15 Pro Max");
  });
});

describe("products.detail", () => {
  it("returns product by slug", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.products.detail({ slug: "iphone-15-pro-max" });
    expect(result.name).toBe("iPhone 15 Pro Max");
    expect(result.price).toBe("9999.99");
  });

  it("throws NOT_FOUND for unknown slug", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    await expect(caller.products.detail({ slug: "unknown-product" })).rejects.toThrow();
  });
});

describe("installments.calculate", () => {
  it("returns 12 installment options", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.installments.calculate({ total: 1200 });
    expect(result).toHaveLength(12);
  });

  it("first option is à vista with no interest", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.installments.calculate({ total: 1200 });
    expect(result[0]?.installments).toBe(1);
    expect(result[0]?.hasInterest).toBe(false);
    expect(result[0]?.totalAmount).toBe(1200);
  });

  it("installments > 1 have interest", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.installments.calculate({ total: 1200 });
    expect(result[1]?.hasInterest).toBe(true);
    expect(result[1]?.totalAmount).toBeGreaterThan(1200);
  });
});

describe("cart.get", () => {
  it("returns cart for authenticated user", async () => {
    const caller = appRouter.createCaller(createUserCtx());
    const result = await caller.cart.get();
    expect(result.items).toHaveLength(0);
  });
});

describe("auth.me", () => {
  it("returns null for unauthenticated user", async () => {
    const caller = appRouter.createCaller(createPublicCtx());
    const result = await caller.auth.me();
    expect(result).toBeNull();
  });

  it("returns user for authenticated user", async () => {
    const caller = appRouter.createCaller(createUserCtx());
    const result = await caller.auth.me();
    expect(result?.email).toBe("test@example.com");
  });
});

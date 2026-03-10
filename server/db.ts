import { eq, desc, and, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  products,
  categories,
  carts,
  cartItems,
  orders,
  orderItems,
  reviews,
  InsertProduct,
  InsertOrder,
  Product,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    const value = user[field];
    if (value !== undefined) {
      values[field] = value ?? null;
      updateSet[field] = value ?? null;
    }
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

// ─── Categories ───────────────────────────────────────────────────────────────
export async function getCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).orderBy(categories.name);
}

export async function seedCategoriesIfEmpty() {
  const db = await getDb();
  if (!db) return;
  const existing = await db.select().from(categories).limit(1);
  if (existing.length > 0) return;
  await db.insert(categories).values([
    { name: "Apple", slug: "apple" },
    { name: "Xiaomi", slug: "xiaomi" },
    { name: "Samsung", slug: "samsung" },
    { name: "Motorola", slug: "motorola" },
  ]);
}

// ─── Products ─────────────────────────────────────────────────────────────────
export async function getProducts(categorySlug?: string) {
  const db = await getDb();
  if (!db) return [];
  if (categorySlug) {
    const cat = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, categorySlug))
      .limit(1);
    if (!cat[0]) return [];
    return db
      .select()
      .from(products)
      .where(and(eq(products.categoryId, cat[0].id), eq(products.isActive, true)))
      .orderBy(desc(products.createdAt));
  }
  return db
    .select()
    .from(products)
    .where(eq(products.isActive, true))
    .orderBy(desc(products.createdAt));
}

export async function getProductBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  return result[0];
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result[0];
}

export async function createProduct(data: InsertProduct) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(products).values(data);
}

export async function updateProductImage(productId: number, imageUrl: string) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(products).set({ imageUrl }).where(eq(products.id, productId));
}

export async function seedProductsIfEmpty() {
  const db = await getDb();
  if (!db) return;
  const existing = await db.select().from(products).limit(1);
  if (existing.length > 0) return;

  const cats = await db.select().from(categories);
  const apple = cats.find((c) => c.slug === "apple");
  const xiaomi = cats.find((c) => c.slug === "xiaomi");
  const samsung = cats.find((c) => c.slug === "samsung");
  const motorola = cats.find((c) => c.slug === "motorola");

  const items: InsertProduct[] = [
    // Apple
    {
      categoryId: apple!.id,
      name: "iPhone 15 Pro Max",
      slug: "iphone-15-pro-max",
      description:
        "O iPhone 15 Pro Max apresenta o chip A17 Pro, câmera de 48MP com zoom óptico de 5x, tela Super Retina XDR de 6,7 polegadas e estrutura em titânio.",
      price: "9999.99",
      stock: 15,
      brand: "Apple",
      model: "iPhone 15 Pro Max",
      storage: "256GB",
      ram: "8GB",
      color: "Titânio Natural",
      discount: 10,
      imageUrl:
        "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&q=80",
    },
    {
      categoryId: apple!.id,
      name: "iPhone 15",
      slug: "iphone-15",
      description:
        "iPhone 15 com chip A16 Bionic, câmera principal de 48MP, Dynamic Island e USB-C.",
      price: "6999.99",
      stock: 20,
      brand: "Apple",
      model: "iPhone 15",
      storage: "128GB",
      ram: "6GB",
      color: "Rosa",
      discount: 5,
      imageUrl:
        "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&q=80",
    },
    {
      categoryId: apple!.id,
      name: "iPhone 14",
      slug: "iphone-14",
      description:
        "iPhone 14 com chip A15 Bionic, câmera de 12MP e tela Super Retina XDR de 6,1 polegadas.",
      price: "5499.99",
      stock: 25,
      brand: "Apple",
      model: "iPhone 14",
      storage: "128GB",
      ram: "6GB",
      color: "Preto",
      discount: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=400&q=80",
    },
    {
      categoryId: apple!.id,
      name: "iPhone 13",
      slug: "iphone-13",
      description: "iPhone 13 com chip A15 Bionic, sistema de câmera dupla e bateria de longa duração.",
      price: "4299.99",
      stock: 30,
      brand: "Apple",
      model: "iPhone 13",
      storage: "128GB",
      ram: "4GB",
      color: "Azul",
      discount: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=400&q=80",
    },
    // Xiaomi
    {
      categoryId: xiaomi!.id,
      name: "Xiaomi 14 Ultra",
      slug: "xiaomi-14-ultra",
      description:
        "Xiaomi 14 Ultra com câmera Leica, Snapdragon 8 Gen 3 e tela AMOLED de 6,73 polegadas.",
      price: "7499.99",
      stock: 10,
      brand: "Xiaomi",
      model: "14 Ultra",
      storage: "512GB",
      ram: "16GB",
      color: "Preto",
      discount: 8,
      imageUrl:
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&q=80",
    },
    {
      categoryId: xiaomi!.id,
      name: "Xiaomi Redmi Note 13 Pro",
      slug: "xiaomi-redmi-note-13-pro",
      description:
        "Redmi Note 13 Pro com câmera de 200MP, Snapdragon 7s Gen 2 e carregamento de 67W.",
      price: "2199.99",
      stock: 40,
      brand: "Xiaomi",
      model: "Redmi Note 13 Pro",
      storage: "256GB",
      ram: "8GB",
      color: "Roxo",
      discount: 5,
      imageUrl:
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&q=80",
    },
    {
      categoryId: xiaomi!.id,
      name: "Xiaomi POCO X6 Pro",
      slug: "xiaomi-poco-x6-pro",
      description:
        "POCO X6 Pro com Dimensity 8300-Ultra, tela AMOLED 120Hz e câmera de 64MP.",
      price: "2799.99",
      stock: 18,
      brand: "Xiaomi",
      model: "POCO X6 Pro",
      storage: "256GB",
      ram: "12GB",
      color: "Amarelo",
      discount: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&q=80",
    },
    // Samsung
    {
      categoryId: samsung!.id,
      name: "Samsung Galaxy S24 Ultra",
      slug: "samsung-galaxy-s24-ultra",
      description:
        "Galaxy S24 Ultra com S Pen integrada, câmera de 200MP, Snapdragon 8 Gen 3 e tela de 6,8 polegadas.",
      price: "8999.99",
      stock: 12,
      brand: "Samsung",
      model: "Galaxy S24 Ultra",
      storage: "256GB",
      ram: "12GB",
      color: "Titânio Preto",
      discount: 10,
      imageUrl:
        "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&q=80",
    },
    {
      categoryId: samsung!.id,
      name: "Samsung Galaxy A55",
      slug: "samsung-galaxy-a55",
      description:
        "Galaxy A55 com Exynos 1480, câmera tripla de 50MP e tela Super AMOLED de 6,6 polegadas.",
      price: "2599.99",
      stock: 35,
      brand: "Samsung",
      model: "Galaxy A55",
      storage: "128GB",
      ram: "8GB",
      color: "Azul Marinho",
      discount: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=400&q=80",
    },
    // Motorola
    {
      categoryId: motorola!.id,
      name: "Motorola Edge 50 Pro",
      slug: "motorola-edge-50-pro",
      description:
        "Edge 50 Pro com Snapdragon 7 Gen 3, câmera de 50MP com OIS e carregamento de 125W.",
      price: "3299.99",
      stock: 22,
      brand: "Motorola",
      model: "Edge 50 Pro",
      storage: "256GB",
      ram: "12GB",
      color: "Preto",
      discount: 5,
      imageUrl:
        "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&q=80",
    },
    {
      categoryId: motorola!.id,
      name: "Motorola Moto G84",
      slug: "motorola-moto-g84",
      description:
        "Moto G84 com Snapdragon 695, tela pOLED de 6,5 polegadas e câmera de 50MP.",
      price: "1599.99",
      stock: 50,
      brand: "Motorola",
      model: "Moto G84",
      storage: "256GB",
      ram: "12GB",
      color: "Marshmallow Blue",
      discount: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&q=80",
    },
  ];

  await db.insert(products).values(items);
}

// ─── Reviews ──────────────────────────────────────────────────────────────────
export async function getReviewsByProduct(productId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(reviews)
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt));
}

export async function addReview(data: {
  productId: number;
  userId: number;
  rating: number;
  comment?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(reviews).values(data);
}

// ─── Cart ─────────────────────────────────────────────────────────────────────
export async function getOrCreateCart(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  let cart = (await db.select().from(carts).where(eq(carts.userId, userId)).limit(1))[0];
  if (!cart) {
    await db.insert(carts).values({ userId });
    cart = (await db.select().from(carts).where(eq(carts.userId, userId)).limit(1))[0];
  }
  return cart!;
}

export async function getCartWithItems(userId: number) {
  const db = await getDb();
  if (!db) return { cart: null, items: [] };
  const cart = await getOrCreateCart(userId);
  const items = await db
    .select({
      id: cartItems.id,
      cartId: cartItems.cartId,
      productId: cartItems.productId,
      quantity: cartItems.quantity,
      product: products,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .where(eq(cartItems.cartId, cart.id));
  return { cart, items };
}

export async function addToCart(userId: number, productId: number, quantity = 1) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const cart = await getOrCreateCart(userId);
  const existing = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, productId)))
    .limit(1);
  if (existing[0]) {
    await db
      .update(cartItems)
      .set({ quantity: existing[0].quantity + quantity })
      .where(eq(cartItems.id, existing[0].id));
  } else {
    await db.insert(cartItems).values({ cartId: cart.id, productId, quantity });
  }
}

export async function updateCartItemQuantity(cartItemId: number, quantity: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  if (quantity <= 0) {
    await db.delete(cartItems).where(eq(cartItems.id, cartItemId));
  } else {
    await db.update(cartItems).set({ quantity }).where(eq(cartItems.id, cartItemId));
  }
}

export async function removeFromCart(cartItemId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(cartItems).where(eq(cartItems.id, cartItemId));
}

export async function clearCart(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const cart = await getOrCreateCart(userId);
  await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
}

// ─── Orders ───────────────────────────────────────────────────────────────────
export async function createOrder(data: {
  userId: number;
  totalAmount: string;
  installments: number;
  installmentValue: string;
  paymentMethod: string;
  customerName?: string;
  customerEmail?: string;
  items: { productId: number; quantity: number; unitPrice: string }[];
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(orders).values({
    userId: data.userId,
    totalAmount: data.totalAmount,
    installments: data.installments,
    installmentValue: data.installmentValue,
    paymentMethod: data.paymentMethod,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    status: "pending",
  });
  const order = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, data.userId))
    .orderBy(desc(orders.createdAt))
    .limit(1);
  if (order[0]) {
    await db.insert(orderItems).values(
      data.items.map((item) => ({
        orderId: order[0]!.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      }))
    );
  }
  return order[0];
}

export async function getOrdersByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt));
}

export async function getOrderWithItems(orderId: number) {
  const db = await getDb();
  if (!db) return null;
  const order = (await db.select().from(orders).where(eq(orders.id, orderId)).limit(1))[0];
  if (!order) return null;
  const items = await db
    .select({
      id: orderItems.id,
      orderId: orderItems.orderId,
      productId: orderItems.productId,
      quantity: orderItems.quantity,
      unitPrice: orderItems.unitPrice,
      product: products,
    })
    .from(orderItems)
    .innerJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, orderId));
  return { order, items };
}

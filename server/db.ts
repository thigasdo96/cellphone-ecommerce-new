import { eq, desc, and, asc, count, like, lt } from "drizzle-orm";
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
  User,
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

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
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
  ]);
}

const ITENS_POR_PAGINA_MAX = 12;

export type ListagemProdutos = {
  produtos: Product[];
  total: number;
  pagina: number;
  tamanhoPagina: number;
  totalPaginas: number;
};

// ─── Products ─────────────────────────────────────────────────────────────────
export async function getProducts(opcoes?: {
  categoriaSlug?: string;
  pagina?: number;
  tamanhoPagina?: number;
  ordenarPreco?: "recentes" | "menor" | "maior";
  termoBusca?: string;
}): Promise<ListagemProdutos> {
  const db = await getDb();
  if (!db) {
    return { produtos: [], total: 0, pagina: 1, tamanhoPagina: ITENS_POR_PAGINA_MAX, totalPaginas: 0 };
  }

  const pagina = Math.max(1, opcoes?.pagina ?? 1);
  const tamanhoPagina = Math.min(
    ITENS_POR_PAGINA_MAX,
    Math.max(1, opcoes?.tamanhoPagina ?? ITENS_POR_PAGINA_MAX)
  );
  const ordenar = opcoes?.ordenarPreco ?? "recentes";

  let idCategoria: number | undefined;
  if (opcoes?.categoriaSlug) {
    const cat = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, opcoes.categoriaSlug))
      .limit(1);
    if (!cat[0]) {
      return { produtos: [], total: 0, pagina, tamanhoPagina, totalPaginas: 0 };
    }
    idCategoria = cat[0].id;
  }

  let onde =
    idCategoria !== undefined
      ? and(eq(products.isActive, true), eq(products.categoryId, idCategoria))
      : eq(products.isActive, true);

  const busca = opcoes?.termoBusca?.trim();
  if (busca) {
    onde = and(onde, like(products.name, `%${busca}%`));
  }
  const [{ total }] = await db.select({ total: count() }).from(products).where(onde);
  const totalPaginas = total === 0 ? 0 : Math.ceil(total / tamanhoPagina);
  const offset = (pagina - 1) * tamanhoPagina;

  const ordem =
    ordenar === "menor"
      ? [asc(products.price)]
      : ordenar === "maior"
        ? [desc(products.price)]
        : [desc(products.createdAt)];

  const produtos = await db
    .select()
    .from(products)
    .where(onde)
    .orderBy(...ordem)
    .limit(tamanhoPagina)
    .offset(offset);

  return {
    produtos,
    total,
    pagina,
    tamanhoPagina,
    totalPaginas,
  };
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

export async function createProduct(data: InsertProduct): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(products).values(data);
  const row = await db.select({ id: products.id }).from(products).where(eq(products.slug, data.slug)).limit(1);
  if (!row[0]) throw new Error("Não foi possível obter o ID do produto criado");
  return row[0].id;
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

  const items: InsertProduct[] = [
    // Apple
    {
      categoryId: apple!.id,
      name: "iPhone 16 Pro Max",
      slug: "iphone-16-pro-max",
      description:
        "O iPhone 16 Pro Max apresenta o chip A18 Pro, câmera de 48MP com zoom óptico de 5x, tela Super Retina XDR de 6,9 polegadas e estrutura em titânio. O mais avançado iPhone já criado.",
      price: "10999.99",
      stock: 15,
      brand: "Apple",
      model: "iPhone 16 Pro Max",
      storage: "256GB",
      ram: "8GB",
      color: "Titânio Natural",
      discount: 10,
      imageUrl:
        "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&q=80",
    },
    {
      categoryId: apple!.id,
      name: "iPhone 16 Pro",
      slug: "iphone-16-pro",
      description:
        "iPhone 16 Pro com chip A18 Pro, câmera de 48MP, Dynamic Island, USB-C e tela de 6,3 polegadas.",
      price: "9499.99",
      stock: 20,
      brand: "Apple",
      model: "iPhone 16 Pro",
      storage: "128GB",
      ram: "8GB",
      color: "Titânio Preto",
      discount: 5,
      imageUrl:
        "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&q=80",
    },
    {
      categoryId: apple!.id,
      name: "iPhone 15 Pro Max",
      slug: "iphone-15-pro-max",
      description:
        "iPhone 15 Pro Max com chip A17 Pro, câmera de 48MP com zoom óptico de 5x e estrutura em titânio.",
      price: "8999.99",
      stock: 25,
      brand: "Apple",
      model: "iPhone 15 Pro Max",
      storage: "256GB",
      ram: "8GB",
      color: "Titânio Azul",
      discount: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=400&q=80",
    },
    {
      categoryId: apple!.id,
      name: "iPhone 15",
      slug: "iphone-15",
      description: "iPhone 15 com chip A16 Bionic, câmera de 48MP, Dynamic Island e USB-C. Disponível em várias cores.",
      price: "6499.99",
      stock: 30,
      brand: "Apple",
      model: "iPhone 15",
      storage: "128GB",
      ram: "6GB",
      color: "Rosa",
      discount: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=400&q=80",
    },
    {
      categoryId: apple!.id,
      name: "iPhone 14",
      slug: "iphone-14",
      description:
        "iPhone 14 com chip A15 Bionic, câmera de 12MP e tela Super Retina XDR de 6,1 polegadas. Ótimo custo-benefício.",
      price: "4999.99",
      stock: 35,
      brand: "Apple",
      model: "iPhone 14",
      storage: "128GB",
      ram: "6GB",
      color: "Preto",
      discount: 15,
      imageUrl:
        "https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=400&q=80",
    },
    // Xiaomi
    {
      categoryId: xiaomi!.id,
      name: "Xiaomi 14 Ultra",
      slug: "xiaomi-14-ultra",
      description:
        "Xiaomi 14 Ultra com câmera Leica quad, Snapdragon 8 Gen 3, tela AMOLED de 6,73 polegadas e carregamento de 90W.",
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
      name: "Xiaomi 14",
      slug: "xiaomi-14",
      description:
        "Xiaomi 14 com Snapdragon 8 Gen 3, câmera Leica de 50MP e tela AMOLED de 6,36 polegadas.",
      price: "5299.99",
      stock: 18,
      brand: "Xiaomi",
      model: "14",
      storage: "256GB",
      ram: "12GB",
      color: "Preto",
      discount: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&q=80",
    },
    {
      categoryId: xiaomi!.id,
      name: "Xiaomi Redmi Note 13 Pro+",
      slug: "xiaomi-redmi-note-13-pro-plus",
      description:
        "Redmi Note 13 Pro+ com câmera de 200MP, Dimensity 7200-Ultra e carregamento turbo de 120W.",
      price: "2799.99",
      stock: 40,
      brand: "Xiaomi",
      model: "Redmi Note 13 Pro+",
      storage: "256GB",
      ram: "12GB",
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
        "POCO X6 Pro com Dimensity 8300-Ultra, tela AMOLED 120Hz, câmera de 64MP e bateria de 5000mAh.",
      price: "2399.99",
      stock: 22,
      brand: "Xiaomi",
      model: "POCO X6 Pro",
      storage: "256GB",
      ram: "12GB",
      color: "Amarelo",
      discount: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&q=80",
    },
    {
      categoryId: xiaomi!.id,
      name: "Xiaomi Redmi 13C",
      slug: "xiaomi-redmi-13c",
      description:
        "Redmi 13C com MediaTek Helio G85, câmera de 50MP e bateria de 5000mAh. Excelente entrada de linha.",
      price: "899.99",
      stock: 60,
      brand: "Xiaomi",
      model: "Redmi 13C",
      storage: "128GB",
      ram: "4GB",
      color: "Azul",
      discount: 0,
      imageUrl:
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&q=80",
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

const QTD_MAX_CARRINHO = 100;

export async function itemCarrinhoDoUsuario(cartItemId: number, userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const linha = await db
    .select({ id: cartItems.id })
    .from(cartItems)
    .innerJoin(carts, eq(cartItems.cartId, carts.id))
    .where(and(eq(cartItems.id, cartItemId), eq(carts.userId, userId)))
    .limit(1);
  return linha.length > 0;
}

export async function addToCart(userId: number, productId: number, quantity = 1) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  if (quantity < 1 || quantity > QTD_MAX_CARRINHO) {
    throw new Error(`Informe uma quantidade entre 1 e ${QTD_MAX_CARRINHO}`);
  }

  const produto = await getProductById(productId);
  if (!produto || !produto.isActive) {
    throw new Error("Produto não encontrado ou indisponível");
  }

  const cart = await getOrCreateCart(userId);
  const existing = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, productId)))
    .limit(1);

  const qtdAtual = existing[0]?.quantity ?? 0;
  const novaQtd = qtdAtual + quantity;
  if (novaQtd > QTD_MAX_CARRINHO) {
    throw new Error(`Quantidade máxima por item no carrinho: ${QTD_MAX_CARRINHO}`);
  }
  if (produto.stock < novaQtd) {
    throw new Error("Quantidade acima do estoque disponível");
  }

  if (existing[0]) {
    await db
      .update(cartItems)
      .set({ quantity: novaQtd })
      .where(eq(cartItems.id, existing[0].id));
  } else {
    await db.insert(cartItems).values({ cartId: cart.id, productId, quantity });
  }
}

export async function updateCartItemQuantity(
  cartItemId: number,
  quantity: number,
  userId: number
) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  const ok = await itemCarrinhoDoUsuario(cartItemId, userId);
  if (!ok) throw new Error("Item do carrinho inválido");

  if (quantity <= 0) {
    await db.delete(cartItems).where(eq(cartItems.id, cartItemId));
    return;
  }
  if (quantity > QTD_MAX_CARRINHO) {
    throw new Error(`Quantidade máxima por item no carrinho: ${QTD_MAX_CARRINHO}`);
  }

  const linha = await db
    .select({
      productId: cartItems.productId,
    })
    .from(cartItems)
    .where(eq(cartItems.id, cartItemId))
    .limit(1);
  const produto = linha[0] ? await getProductById(linha[0].productId) : undefined;
  if (!produto || !produto.isActive) {
    throw new Error("Produto não encontrado ou indisponível");
  }
  if (produto.stock < quantity) {
    throw new Error("Quantidade acima do estoque disponível");
  }

  await db.update(cartItems).set({ quantity }).where(eq(cartItems.id, cartItemId));
}

export async function removeFromCart(cartItemId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  const ok = await itemCarrinhoDoUsuario(cartItemId, userId);
  if (!ok) throw new Error("Item do carrinho inválido");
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
  deliveryAddress?: string;
  items: { productId: number; quantity: number; unitPrice: string }[];
}) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  await db.insert(orders).values({
    userId: data.userId,
    totalAmount: data.totalAmount,
    installments: data.installments,
    installmentValue: data.installmentValue,
    paymentMethod: data.paymentMethod,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    deliveryAddress: data.deliveryAddress,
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

// ─── Administração ───────────────────────────────────────────────────────────

const ESTOQUE_BAIXO_LIMITE = 5;

export async function adminContarProdutos(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const [{ n }] = await db.select({ n: count() }).from(products);
  return n;
}

export async function adminContarPedidos(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const [{ n }] = await db.select({ n: count() }).from(orders);
  return n;
}

export async function adminContarUsuarios(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const [{ n }] = await db.select({ n: count() }).from(users);
  return n;
}

export async function adminContarAdmins(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const [{ n }] = await db.select({ n: count() }).from(users).where(eq(users.role, "admin"));
  return n;
}

export async function adminUltimosPedidos(limite: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      order: orders,
      clienteNome: users.name,
      clienteEmail: users.email,
    })
    .from(orders)
    .leftJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(orders.createdAt))
    .limit(limite);
}

export async function adminProdutosEstoqueBaixo(limite: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(products)
    .where(and(eq(products.isActive, true), lt(products.stock, ESTOQUE_BAIXO_LIMITE)))
    .orderBy(asc(products.stock))
    .limit(limite);
}

export async function adminListarTodosProdutos() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      produto: products,
      categoria: categories,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .orderBy(desc(products.id));
}

export async function atualizarProduto(
  id: number,
  dados: Partial<Omit<InsertProduct, "id">> & { id?: never }
) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  const limpo = Object.fromEntries(
    Object.entries(dados).filter(([, v]) => v !== undefined)
  ) as Partial<Omit<InsertProduct, "id">>;
  await db.update(products).set(limpo).where(eq(products.id, id));
}

export async function contarReferenciasProdutoEmPedidos(productId: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const [{ n }] = await db
    .select({ n: count() })
    .from(orderItems)
    .where(eq(orderItems.productId, productId));
  return n;
}

/** Remove ou desativa produto: se já vendido, apenas desativa. */
export async function excluirOuDesativarProduto(id: number): Promise<"deleted" | "deactivated"> {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  const refs = await contarReferenciasProdutoEmPedidos(id);
  if (refs > 0) {
    await db.update(products).set({ isActive: false }).where(eq(products.id, id));
    return "deactivated";
  }
  await db.delete(products).where(eq(products.id, id));
  return "deleted";
}

export type StatusPedido = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";

export async function adminListarTodosPedidos(filtroStatus?: StatusPedido) {
  const db = await getDb();
  if (!db) return [];
  const q = db
    .select({
      order: orders,
      clienteNome: users.name,
      clienteEmail: users.email,
    })
    .from(orders)
    .leftJoin(users, eq(orders.userId, users.id));
  if (filtroStatus) {
    return q.where(eq(orders.status, filtroStatus)).orderBy(desc(orders.createdAt));
  }
  return q.orderBy(desc(orders.createdAt));
}

export async function atualizarStatusPedido(orderId: number, status: StatusPedido) {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");
  await db.update(orders).set({ status }).where(eq(orders.id, orderId));
}

export async function adminListarUsuarios(): Promise<User[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(desc(users.createdAt));
}

export async function definirPapelUsuario(
  userId: number,
  role: "user" | "admin",
  solicitanteId: number
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Banco de dados indisponível");

  if (role === "user") {
    const totalAdmins = await adminContarAdmins();
    const alvo = await getUserById(userId);
    if (alvo?.role === "admin" && totalAdmins <= 1) {
      throw new Error("Não é possível remover o último administrador do sistema.");
    }
    if (userId === solicitanteId && alvo?.role === "admin") {
      throw new Error("Você não pode remover sua própria permissão de administrador.");
    }
  }

  await db.update(users).set({ role }).where(eq(users.id, userId));
}

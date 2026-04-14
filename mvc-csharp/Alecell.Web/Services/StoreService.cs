using Alecell.Web.Data;
using Alecell.Web.Models;
using Microsoft.EntityFrameworkCore;

namespace Alecell.Web.Services;

public class StoreService(AppDbContext db)
{
    public const int ItensPorPaginaMax = 12;
    public const int QtdMaxCarrinho = 100;
    private const int EstoqueBaixoLimite = 5;

    public async Task<IReadOnlyList<Category>> GetCategoriesAsync(CancellationToken ct = default) =>
        await db.Categories.AsNoTracking().OrderBy(c => c.Name).ToListAsync(ct);

    public sealed record ListagemProdutos(
        IReadOnlyList<Product> Produtos,
        int Total,
        int Pagina,
        int TamanhoPagina,
        int TotalPaginas);

    public async Task<ListagemProdutos> GetProductsAsync(
        string? categoriaSlug,
        int pagina,
        int tamanhoPagina,
        string ordenarPreco,
        string? termoBusca,
        CancellationToken ct = default)
    {
        pagina = Math.Max(1, pagina);
        tamanhoPagina = Math.Min(ItensPorPaginaMax, Math.Max(1, tamanhoPagina));

        var query = db.Products.AsNoTracking().Include(p => p.Category).Where(p => p.IsActive);

        if (!string.IsNullOrWhiteSpace(categoriaSlug))
        {
            var cat = await db.Categories.AsNoTracking().FirstOrDefaultAsync(c => c.Slug == categoriaSlug, ct);
            if (cat == null)
                return new ListagemProdutos([], 0, pagina, tamanhoPagina, 0);
            query = query.Where(p => p.CategoryId == cat.Id);
        }

        var busca = termoBusca?.Trim();
        if (!string.IsNullOrEmpty(busca))
            query = query.Where(p => p.Name.Contains(busca));

        var total = await query.CountAsync(ct);
        var totalPaginas = total == 0 ? 0 : (int)Math.Ceiling(total / (double)tamanhoPagina);
        var offset = (pagina - 1) * tamanhoPagina;

        query = ordenarPreco switch
        {
            "menor" => query.OrderBy(p => p.Price),
            "maior" => query.OrderByDescending(p => p.Price),
            _ => query.OrderByDescending(p => p.CreatedAt),
        };

        var produtos = await query.Skip(offset).Take(tamanhoPagina).ToListAsync(ct);
        return new ListagemProdutos(produtos, total, pagina, tamanhoPagina, totalPaginas);
    }

    public Task<Product?> GetProductBySlugAsync(string slug, CancellationToken ct = default) =>
        db.Products.AsNoTracking().Include(p => p.Category).FirstOrDefaultAsync(p => p.Slug == slug, ct);

    public Task<Product?> GetProductByIdAsync(int id, CancellationToken ct = default) =>
        db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id, ct);

    public async Task<IReadOnlyList<Review>> GetReviewsByProductAsync(int productId, CancellationToken ct = default) =>
        await db.Reviews.AsNoTracking().Where(r => r.ProductId == productId).OrderByDescending(r => r.CreatedAt).ToListAsync(ct);

    public async Task AddReviewAsync(int productId, int userId, int rating, string? comment, CancellationToken ct = default)
    {
        db.Reviews.Add(new Review
        {
            ProductId = productId,
            UserId = userId,
            Rating = rating,
            Comment = comment,
            CreatedAt = DateTime.UtcNow,
        });
        await db.SaveChangesAsync(ct);
    }

    private async Task<Cart> GetOrCreateCartAsync(int userId, CancellationToken ct)
    {
        var cart = await db.Carts.Include(c => c.Items).FirstOrDefaultAsync(c => c.UserId == userId, ct);
        if (cart != null)
            return cart;

        var now = DateTime.UtcNow;
        cart = new Cart { UserId = userId, CreatedAt = now, UpdatedAt = now };
        db.Carts.Add(cart);
        await db.SaveChangesAsync(ct);
        return cart;
    }

    public async Task<(Cart Cart, IReadOnlyList<(CartItem Item, Product Product)>)> GetCartWithItemsAsync(
        int userId,
        CancellationToken ct = default)
    {
        var cart = await GetOrCreateCartAsync(userId, ct);
        var rows = await db.CartItems.AsNoTracking()
            .Where(ci => ci.CartId == cart.Id)
            .Join(db.Products, ci => ci.ProductId, p => p.Id, (ci, p) => new { ci, p })
            .ToListAsync(ct);
        var list = rows.Select(x => (x.ci, x.p)).ToList();
        return (cart, list);
    }

    private Task<bool> ItemCarrinhoDoUsuarioAsync(int cartItemId, int userId, CancellationToken ct) =>
        db.CartItems
            .Join(db.Carts, ci => ci.CartId, c => c.Id, (ci, c) => new { ci, c })
            .AnyAsync(x => x.ci.Id == cartItemId && x.c.UserId == userId, ct);

    public async Task AddToCartAsync(int userId, int productId, int quantity, CancellationToken ct = default)
    {
        if (quantity is < 1 or > QtdMaxCarrinho)
            throw new InvalidOperationException($"Informe uma quantidade entre 1 e {QtdMaxCarrinho}.");

        var produto = await db.Products.FirstOrDefaultAsync(p => p.Id == productId, ct);
        if (produto == null || !produto.IsActive)
            throw new InvalidOperationException("Produto não encontrado ou indisponível.");

        var cart = await GetOrCreateCartAsync(userId, ct);
        var existing = await db.CartItems.FirstOrDefaultAsync(
            ci => ci.CartId == cart.Id && ci.ProductId == productId,
            ct);

        var qtdAtual = existing?.Quantity ?? 0;
        var novaQtd = qtdAtual + quantity;
        if (novaQtd > QtdMaxCarrinho)
            throw new InvalidOperationException($"Quantidade máxima por item no carrinho: {QtdMaxCarrinho}");
        if (produto.Stock < novaQtd)
            throw new InvalidOperationException("Quantidade acima do estoque disponível.");

        if (existing != null)
        {
            existing.Quantity = novaQtd;
        }
        else
        {
            db.CartItems.Add(new CartItem
            {
                CartId = cart.Id,
                ProductId = productId,
                Quantity = quantity,
                CreatedAt = DateTime.UtcNow,
            });
        }

        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateCartItemQuantityAsync(int cartItemId, int quantity, int userId, CancellationToken ct = default)
    {
        if (!await ItemCarrinhoDoUsuarioAsync(cartItemId, userId, ct))
            throw new InvalidOperationException("Item do carrinho inválido");

        if (quantity <= 0)
        {
            var del = await db.CartItems.FirstAsync(ci => ci.Id == cartItemId, ct);
            db.CartItems.Remove(del);
            await db.SaveChangesAsync(ct);
            return;
        }

        if (quantity > QtdMaxCarrinho)
            throw new InvalidOperationException($"Quantidade máxima por item no carrinho: {QtdMaxCarrinho}");

        var item = await db.CartItems.FirstAsync(ci => ci.Id == cartItemId, ct);
        var produto = await db.Products.FirstAsync(p => p.Id == item.ProductId, ct);
        if (!produto.IsActive)
            throw new InvalidOperationException("Produto não encontrado ou indisponível.");
        if (produto.Stock < quantity)
            throw new InvalidOperationException("Quantidade acima do estoque disponível.");

        item.Quantity = quantity;
        await db.SaveChangesAsync(ct);
    }

    public async Task RemoveFromCartAsync(int cartItemId, int userId, CancellationToken ct = default)
    {
        if (!await ItemCarrinhoDoUsuarioAsync(cartItemId, userId, ct))
            throw new InvalidOperationException("Item do carrinho inválido");
        var item = await db.CartItems.FirstAsync(ci => ci.Id == cartItemId, ct);
        db.CartItems.Remove(item);
        await db.SaveChangesAsync(ct);
    }

    public async Task ClearCartAsync(int userId, CancellationToken ct = default)
    {
        var cart = await GetOrCreateCartAsync(userId, ct);
        var items = await db.CartItems.Where(ci => ci.CartId == cart.Id).ToListAsync(ct);
        db.CartItems.RemoveRange(items);
        await db.SaveChangesAsync(ct);
    }

    public async Task<Order?> CreateOrderAsync(
        int userId,
        int installments,
        string paymentMethod,
        string deliveryAddress,
        string? customerName,
        string? customerEmail,
        CancellationToken ct = default)
    {
        var (_, items) = await GetCartWithItemsAsync(userId, ct);
        if (items.Count == 0)
            throw new InvalidOperationException("Carrinho vazio");

        decimal total = items.Sum(i => i.Product.Price * i.Item.Quantity);
        var parcelas = paymentMethod == "credit_card" ? installments : 1;
        var parc = ParcelamentoService.Calcular(total, parcelas);

        var now = DateTime.UtcNow;
        var order = new Order
        {
            UserId = userId,
            Status = "pending",
            TotalAmount = Math.Round(parc.TotalComJuros, 2),
            Installments = parcelas,
            InstallmentValue = Math.Round(parc.ValorParcela, 2),
            PaymentMethod = paymentMethod,
            CustomerName = customerName,
            CustomerEmail = customerEmail,
            DeliveryAddress = deliveryAddress,
            CreatedAt = now,
            UpdatedAt = now,
        };
        db.Orders.Add(order);
        await db.SaveChangesAsync(ct);

        foreach (var row in items)
        {
            db.OrderItems.Add(new OrderItem
            {
                OrderId = order.Id,
                ProductId = row.Product.Id,
                Quantity = row.Item.Quantity,
                UnitPrice = row.Product.Price,
                CreatedAt = now,
            });
        }

        await db.SaveChangesAsync(ct);
        await ClearCartAsync(userId, ct);
        return order;
    }

    public async Task<IReadOnlyList<Order>> GetOrdersByUserAsync(int userId, CancellationToken ct = default) =>
        await db.Orders.AsNoTracking().Where(o => o.UserId == userId).OrderByDescending(o => o.CreatedAt).ToListAsync(ct);

    public async Task<(Order Order, IReadOnlyList<(OrderItem Item, Product Product)>)?> GetOrderWithItemsAsync(
        int orderId,
        CancellationToken ct = default)
    {
        var order = await db.Orders.AsNoTracking().FirstOrDefaultAsync(o => o.Id == orderId, ct);
        if (order == null)
            return null;

        var rows = await db.OrderItems.AsNoTracking()
            .Where(oi => oi.OrderId == orderId)
            .Join(db.Products, oi => oi.ProductId, p => p.Id, (oi, p) => new { oi, p })
            .ToListAsync(ct);
        return (order, rows.Select(x => (x.oi, x.p)).ToList());
    }

    // ─── Admin ───────────────────────────────────────────────────────────────

    public Task<int> AdminContarProdutosAsync(CancellationToken ct = default) =>
        db.Products.CountAsync(ct);

    public Task<int> AdminContarPedidosAsync(CancellationToken ct = default) =>
        db.Orders.CountAsync(ct);

    public Task<int> AdminContarUsuariosAsync(CancellationToken ct = default) =>
        db.Users.CountAsync(ct);

    public Task<int> AdminContarAdminsAsync(CancellationToken ct = default) =>
        db.Users.CountAsync(u => u.Role == "admin", ct);

    public async Task<IReadOnlyList<(Order Order, string? ClienteNome, string? ClienteEmail)>> AdminUltimosPedidosAsync(
        int limite,
        CancellationToken ct = default)
    {
        var rows = await db.Orders.AsNoTracking()
            .OrderByDescending(o => o.CreatedAt)
            .Take(limite)
            .Join(db.Users.AsNoTracking(), o => o.UserId, u => u.Id, (o, u) => new { o, u.Name, u.Email })
            .ToListAsync(ct);
        return rows
            .Select(r => (Order: r.o, ClienteNome: (string?)r.Name, ClienteEmail: (string?)r.Email))
            .ToList();
    }

    public async Task<IReadOnlyList<Product>> AdminProdutosEstoqueBaixoAsync(int limite, CancellationToken ct = default) =>
        await db.Products.AsNoTracking()
            .Where(p => p.IsActive && p.Stock < EstoqueBaixoLimite)
            .OrderBy(p => p.Stock)
            .Take(limite)
            .ToListAsync(ct);

    public async Task<IReadOnlyList<(Product Produto, Category Categoria)>> AdminListarTodosProdutosAsync(
        CancellationToken ct = default)
    {
        var rows = await db.Products.AsNoTracking()
            .Join(db.Categories.AsNoTracking(), p => p.CategoryId, c => c.Id, (p, c) => new { p, c })
            .OrderByDescending(x => x.p.Id)
            .ToListAsync(ct);
        return rows.Select(x => (x.p, x.c)).ToList();
    }

    public async Task<int> CreateProductAsync(Product dados, CancellationToken ct = default)
    {
        dados.CreatedAt = DateTime.UtcNow;
        dados.UpdatedAt = DateTime.UtcNow;
        db.Products.Add(dados);
        await db.SaveChangesAsync(ct);
        return dados.Id;
    }

    public async Task AtualizarProdutoAsync(int id, Action<Product> apply, CancellationToken ct = default)
    {
        var p = await db.Products.FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new InvalidOperationException("Produto não encontrado");
        apply(p);
        p.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateProductImageAsync(int productId, string imageUrl, CancellationToken ct = default)
    {
        var p = await db.Products.FirstOrDefaultAsync(x => x.Id == productId, ct)
            ?? throw new InvalidOperationException("Produto não encontrado");
        p.ImageUrl = imageUrl;
        p.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task<int> ContarReferenciasProdutoEmPedidosAsync(int productId, CancellationToken ct = default) =>
        await db.OrderItems.CountAsync(oi => oi.ProductId == productId, ct);

    public async Task<string> ExcluirOuDesativarProdutoAsync(int id, CancellationToken ct = default)
    {
        var refs = await ContarReferenciasProdutoEmPedidosAsync(id, ct);
        if (refs > 0)
        {
            var p = await db.Products.FirstAsync(x => x.Id == id, ct);
            p.IsActive = false;
            p.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
            return "desativado";
        }

        var prod = await db.Products.FirstAsync(x => x.Id == id, ct);
        db.Products.Remove(prod);
        await db.SaveChangesAsync(ct);
        return "removido";
    }

    public async Task<IReadOnlyList<(Order Order, string? ClienteNome, string? ClienteEmail)>> AdminListarTodosPedidosAsync(
        string? filtroStatus,
        CancellationToken ct = default)
    {
        var q =
            from o in db.Orders.AsNoTracking()
            join u in db.Users.AsNoTracking() on o.UserId equals u.Id into gj
            from u in gj.DefaultIfEmpty()
            select new { o, Nome = u != null ? u.Name : null, Email = u != null ? u.Email : null };

        if (!string.IsNullOrEmpty(filtroStatus))
            q = q.Where(x => x.o.Status == filtroStatus);

        var rows = await q.OrderByDescending(x => x.o.CreatedAt).ToListAsync(ct);
        return rows
            .Select(x => (Order: x.o, ClienteNome: (string?)x.Nome, ClienteEmail: (string?)x.Email))
            .ToList();
    }

    public async Task AtualizarStatusPedidoAsync(int orderId, string status, CancellationToken ct = default)
    {
        var o = await db.Orders.FirstAsync(x => x.Id == orderId, ct);
        o.Status = status;
        o.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<User>> AdminListarUsuariosAsync(CancellationToken ct = default)
    {
        IReadOnlyList<User> list = await db.Users.AsNoTracking().OrderByDescending(u => u.CreatedAt).ToListAsync(ct);
        return list;
    }

    public async Task DefinirPapelUsuarioAsync(int userId, string role, int solicitanteId, CancellationToken ct = default)
    {
        if (role == "user")
        {
            var totalAdmins = await AdminContarAdminsAsync(ct);
            var alvo = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
            if (alvo?.Role == "admin" && totalAdmins <= 1)
                throw new InvalidOperationException("Não é possível remover o último administrador do sistema.");
            if (userId == solicitanteId && alvo?.Role == "admin")
                throw new InvalidOperationException("Você não pode remover sua própria permissão de administrador.");
        }

        var u = await db.Users.FirstAsync(x => x.Id == userId, ct);
        u.Role = role;
        u.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
    }

    // ─── Seed (categorias + amostra) ─────────────────────────────────────────

    public async Task SeedIfEmptyAsync(CancellationToken ct = default)
    {
        if (await db.Categories.AnyAsync(ct))
            return;

        db.Categories.AddRange(
            new Category { Name = "Apple", Slug = "apple", CreatedAt = DateTime.UtcNow },
            new Category { Name = "Xiaomi", Slug = "xiaomi", CreatedAt = DateTime.UtcNow });
        await db.SaveChangesAsync(ct);

        var apple = await db.Categories.FirstAsync(c => c.Slug == "apple", ct);
        var xiaomi = await db.Categories.FirstAsync(c => c.Slug == "xiaomi", ct);

        db.Products.AddRange(
            new Product
            {
                CategoryId = apple.Id,
                Name = "iPhone 16 Pro Max",
                Slug = "iphone-16-pro-max",
                Description = "Chip A18 Pro, câmera 48MP, tela 6,9\".",
                Price = 10999.99m,
                Stock = 15,
                Brand = "Apple",
                Model = "iPhone 16 Pro Max",
                Storage = "256GB",
                Ram = "8GB",
                Color = "Titânio Natural",
                Discount = 10,
                IsActive = true,
                ImageUrl = "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&q=80",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            },
            new Product
            {
                CategoryId = xiaomi.Id,
                Name = "Xiaomi 14",
                Slug = "xiaomi-14",
                Description = "Snapdragon 8 Gen 3, câmera Leica 50MP.",
                Price = 5299.99m,
                Stock = 18,
                Brand = "Xiaomi",
                Model = "14",
                Storage = "256GB",
                Ram = "12GB",
                Color = "Preto",
                IsActive = true,
                ImageUrl = "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=400&q=80",
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
            });

        await db.SaveChangesAsync(ct);
    }
}

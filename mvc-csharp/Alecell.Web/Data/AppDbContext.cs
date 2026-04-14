using Alecell.Web.Models;
using Microsoft.EntityFrameworkCore;

namespace Alecell.Web.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<Cart> Carts => Set<Cart>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(e =>
        {
            e.ToTable("users");
            e.HasIndex(u => u.OpenId).IsUnique();
            e.HasIndex(u => u.Email);
        });

        modelBuilder.Entity<Category>(e =>
        {
            e.ToTable("categories");
            e.HasIndex(c => c.Slug).IsUnique();
        });

        modelBuilder.Entity<Product>(e =>
        {
            e.ToTable("products");
            e.HasIndex(p => p.Slug).IsUnique();
            e.HasIndex(p => p.CategoryId);
            e.HasIndex(p => p.IsActive);
            e.HasOne(p => p.Category).WithMany().HasForeignKey(p => p.CategoryId);
        });

        modelBuilder.Entity<Review>(e =>
        {
            e.ToTable("reviews");
        });

        modelBuilder.Entity<Cart>(e =>
        {
            e.ToTable("carts");
            e.HasIndex(c => c.UserId).IsUnique();
            e.HasMany(c => c.Items).WithOne(i => i.Cart!).HasForeignKey(i => i.CartId);
        });

        modelBuilder.Entity<CartItem>(e =>
        {
            e.ToTable("cart_items");
            e.HasIndex(i => i.CartId);
            e.HasIndex(i => i.ProductId);
            e.HasOne(i => i.Product).WithMany().HasForeignKey(i => i.ProductId);
        });

        modelBuilder.Entity<Order>(e =>
        {
            e.ToTable("orders");
            e.HasIndex(o => o.UserId);
            e.HasIndex(o => o.Status);
            e.HasMany(o => o.OrderItems).WithOne(i => i.Order!).HasForeignKey(i => i.OrderId);
        });

        modelBuilder.Entity<OrderItem>(e =>
        {
            e.ToTable("order_items");
            e.HasIndex(i => i.OrderId);
            e.HasIndex(i => i.ProductId);
            e.HasOne(i => i.Product).WithMany().HasForeignKey(i => i.ProductId);
        });
    }
}

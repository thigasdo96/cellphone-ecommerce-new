using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Alecell.Web.Models;

public class User
{
    public int Id { get; set; }

    [Column("openId")]
    [MaxLength(64)]
    public string OpenId { get; set; } = "";

    public string? Name { get; set; }

    [MaxLength(320)]
    public string? Email { get; set; }

    [Column("loginMethod")]
    [MaxLength(64)]
    public string? LoginMethod { get; set; }

    [MaxLength(10)]
    public string Role { get; set; } = "user";

    [Column("createdAt")]
    public DateTime CreatedAt { get; set; }

    [Column("updatedAt")]
    public DateTime UpdatedAt { get; set; }

    [Column("lastSignedIn")]
    public DateTime LastSignedIn { get; set; }
}

public class Category
{
    public int Id { get; set; }

    [MaxLength(100)]
    public string Name { get; set; } = "";

    [MaxLength(100)]
    public string Slug { get; set; } = "";

    [Column("createdAt")]
    public DateTime CreatedAt { get; set; }
}

public class Product
{
    public int Id { get; set; }

    [Column("categoryId")]
    public int CategoryId { get; set; }

    [MaxLength(200)]
    public string Name { get; set; } = "";

    [MaxLength(200)]
    public string Slug { get; set; } = "";

    public string? Description { get; set; }

    [Column(TypeName = "decimal(10,2)")]
    public decimal Price { get; set; }

    public int Stock { get; set; }

    [Column("imageUrl")]
    public string? ImageUrl { get; set; }

    [MaxLength(100)]
    public string? Brand { get; set; }

    [MaxLength(100)]
    public string? Model { get; set; }

    [MaxLength(50)]
    public string? Storage { get; set; }

    [MaxLength(50)]
    public string? Ram { get; set; }

    [MaxLength(50)]
    public string? Color { get; set; }

    [Column("isActive")]
    public bool IsActive { get; set; } = true;

    public int? Discount { get; set; }

    [Column("createdAt")]
    public DateTime CreatedAt { get; set; }

    [Column("updatedAt")]
    public DateTime UpdatedAt { get; set; }

    public Category? Category { get; set; }
}

public class Review
{
    public int Id { get; set; }

    [Column("productId")]
    public int ProductId { get; set; }

    [Column("userId")]
    public int UserId { get; set; }

    public int Rating { get; set; }

    public string? Comment { get; set; }

    [Column("createdAt")]
    public DateTime CreatedAt { get; set; }
}

public class Cart
{
    public int Id { get; set; }

    [Column("userId")]
    public int UserId { get; set; }

    [Column("createdAt")]
    public DateTime CreatedAt { get; set; }

    [Column("updatedAt")]
    public DateTime UpdatedAt { get; set; }

    public ICollection<CartItem> Items { get; set; } = new List<CartItem>();
}

public class CartItem
{
    public int Id { get; set; }

    [Column("cartId")]
    public int CartId { get; set; }

    [Column("productId")]
    public int ProductId { get; set; }

    public int Quantity { get; set; }

    [Column("createdAt")]
    public DateTime CreatedAt { get; set; }

    public Cart? Cart { get; set; }
    public Product? Product { get; set; }
}

public class Order
{
    public int Id { get; set; }

    [Column("userId")]
    public int UserId { get; set; }

    [MaxLength(32)]
    public string Status { get; set; } = "pending";

    [Column("totalAmount", TypeName = "decimal(10,2)")]
    public decimal TotalAmount { get; set; }

    public int Installments { get; set; } = 1;

    [Column("installmentValue", TypeName = "decimal(10,2)")]
    public decimal? InstallmentValue { get; set; }

    [Column("paymentMethod")]
    [MaxLength(50)]
    public string? PaymentMethod { get; set; }

    [Column("customerName")]
    [MaxLength(200)]
    public string? CustomerName { get; set; }

    [Column("customerEmail")]
    [MaxLength(320)]
    public string? CustomerEmail { get; set; }

    [Column("deliveryAddress")]
    [MaxLength(500)]
    public string? DeliveryAddress { get; set; }

    [Column("createdAt")]
    public DateTime CreatedAt { get; set; }

    [Column("updatedAt")]
    public DateTime UpdatedAt { get; set; }

    public ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
}

public class OrderItem
{
    public int Id { get; set; }

    [Column("orderId")]
    public int OrderId { get; set; }

    [Column("productId")]
    public int ProductId { get; set; }

    public int Quantity { get; set; }

    [Column("unitPrice", TypeName = "decimal(10,2)")]
    public decimal UnitPrice { get; set; }

    [Column("createdAt")]
    public DateTime CreatedAt { get; set; }

    public Order? Order { get; set; }
    public Product? Product { get; set; }
}

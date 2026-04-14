using System.ComponentModel.DataAnnotations;
using Alecell.Web.Models;

namespace Alecell.Web.ViewModels;

public record ProductListPageVm(
    IReadOnlyList<Product> Produtos,
    int Total,
    int Pagina,
    int TamanhoPagina,
    int TotalPaginas,
    IReadOnlyList<Category> Categories,
    string? CategorySlug,
    string Ordenar,
    string? Busca);

public class LoginViewModel
{
    [Required(ErrorMessage = "Informe o OpenId (simula retorno OAuth).")]
    [Display(Name = "OpenId")]
    public string OpenId { get; set; } = "";

    [Display(Name = "Nome")]
    public string? Name { get; set; }

    [Display(Name = "E-mail")]
    [EmailAddress]
    public string? Email { get; set; }
}

public class AddReviewInput
{
    public int ProductId { get; set; }

    [Range(1, 5)]
    public int Rating { get; set; } = 5;

    public string? Comment { get; set; }
}

public class CheckoutViewModel
{
    [Required]
    [Range(1, 12)]
    [Display(Name = "Parcelas")]
    public int Installments { get; set; } = 1;

    [Display(Name = "Forma de pagamento")]
    public string PaymentMethod { get; set; } = "credit_card";

    [Required(ErrorMessage = "Informe o endereço completo (mínimo 10 caracteres).")]
    [MinLength(10, ErrorMessage = "Informe o endereço completo para entrega (mínimo 10 caracteres).")]
    [Display(Name = "Endereço de entrega")]
    public string DeliveryAddress { get; set; } = "";
}

public class ProductAdminViewModel
{
    public int? Id { get; set; }

    [Required]
    [Display(Name = "Categoria")]
    public int CategoryId { get; set; }

    [Required]
    public string Name { get; set; } = "";

    [Required]
    public string Slug { get; set; } = "";

    public string? Description { get; set; }

    [Required]
    [Range(typeof(decimal), "0.01", "999999")]
    public decimal Price { get; set; }

    [Range(0, int.MaxValue)]
    public int Stock { get; set; }

    public string? Brand { get; set; }
    public string? Model { get; set; }
    public string? Storage { get; set; }
    public string? Ram { get; set; }
    public string? Color { get; set; }

    [Range(0, 100)]
    public int Discount { get; set; }

    public string? ImageUrl { get; set; }

    public bool IsActive { get; set; } = true;
}

public class PedidoStatusInput
{
    public int OrderId { get; set; }

    [Required]
    public string Status { get; set; } = "";
}

public class UsuarioPapelInput
{
    public int UserId { get; set; }

    [Required]
    public string Role { get; set; } = "user";
}

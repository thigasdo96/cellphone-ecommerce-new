using Alecell.Web.Models;

namespace Alecell.Web.ViewModels;

public class AdminDashboardVm
{
    public int TotalProdutos { get; set; }
    public int TotalPedidos { get; set; }
    public int TotalUsuarios { get; set; }
    public IReadOnlyList<(Order Order, string? ClienteNome, string? ClienteEmail)> UltimosPedidos { get; set; } = [];
    public IReadOnlyList<Product> EstoqueBaixo { get; set; } = [];
}

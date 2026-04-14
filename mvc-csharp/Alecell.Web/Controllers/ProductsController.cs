using Alecell.Web.Models;
using Alecell.Web.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Alecell.Web.Controllers;

public class ProductsController(StoreService store) : Controller
{
    public async Task<IActionResult> Index(
        string? category,
        int page = 1,
        string ordenar = "recentes",
        string? busca = null,
        CancellationToken ct = default)
    {
        var list = await store.GetProductsAsync(category, page, StoreService.ItensPorPaginaMax, ordenar, busca, ct);
        var cats = await store.GetCategoriesAsync(ct);
        var vm = new ProductListPageVm(
            list.Produtos.ToList(),
            list.Total,
            list.Pagina,
            list.TamanhoPagina,
            list.TotalPaginas,
            cats.ToList(),
            category,
            ordenar,
            busca);
        return View(vm);
    }

    public async Task<IActionResult> Detail(string id, CancellationToken ct)
    {
        var slug = id;
        var product = await store.GetProductBySlugAsync(slug, ct);
        if (product == null)
            return NotFound();

        var reviews = await store.GetReviewsByProductAsync(product.Id, ct);
        ViewBag.Reviews = reviews;
        return View(product);
    }

    [Authorize]
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> AddReview(AddReviewInput input, CancellationToken ct)
    {
        var userId = User.GetUserId();
        if (userId == null)
            return Challenge();

        await store.AddReviewAsync(input.ProductId, userId.Value, input.Rating, input.Comment, ct);
        var p = await store.GetProductByIdAsync(input.ProductId, ct);
        return p == null ? NotFound() : RedirectToAction(nameof(Detail), new { id = p.Slug });
    }
}

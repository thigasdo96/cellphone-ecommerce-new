using Alecell.Web.Models;
using Alecell.Web.Services;
using Alecell.Web.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Alecell.Web.Controllers;

[Authorize(Roles = "admin")]
public class AdminController(StoreService store) : Controller
{
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        var vm = new AdminDashboardVm
        {
            TotalProdutos = await store.AdminContarProdutosAsync(ct),
            TotalPedidos = await store.AdminContarPedidosAsync(ct),
            TotalUsuarios = await store.AdminContarUsuariosAsync(ct),
            UltimosPedidos = await store.AdminUltimosPedidosAsync(5, ct),
            EstoqueBaixo = await store.AdminProdutosEstoqueBaixoAsync(10, ct),
        };
        return View(vm);
    }

    public async Task<IActionResult> Produtos(CancellationToken ct)
    {
        var list = await store.AdminListarTodosProdutosAsync(ct);
        return View(list);
    }

    [HttpGet]
    public async Task<IActionResult> ProdutoEdit(int? id, CancellationToken ct)
    {
        var categories = await store.GetCategoriesAsync(ct);
        ViewBag.Categories = categories;

        if (id == null)
            return View(new ProductAdminViewModel());

        var p = await store.GetProductByIdAsync(id.Value, ct);
        if (p == null)
            return NotFound();

        var vm = new ProductAdminViewModel
        {
            Id = p.Id,
            CategoryId = p.CategoryId,
            Name = p.Name,
            Slug = p.Slug,
            Description = p.Description,
            Price = p.Price,
            Stock = p.Stock,
            Brand = p.Brand,
            Model = p.Model,
            Storage = p.Storage,
            Ram = p.Ram,
            Color = p.Color,
            Discount = p.Discount ?? 0,
            ImageUrl = p.ImageUrl,
            IsActive = p.IsActive,
        };
        return View(vm);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> ProdutoEdit(ProductAdminViewModel vm, CancellationToken ct)
    {
        var categories = await store.GetCategoriesAsync(ct);
        ViewBag.Categories = categories;

        if (!ModelState.IsValid)
            return View(vm);

        try
        {
            if (vm.Id == null || vm.Id == 0)
            {
                var duplicado = await store.GetProductBySlugAsync(vm.Slug, ct);
                if (duplicado != null)
                {
                    ModelState.AddModelError(nameof(vm.Slug), "Já existe um produto com este slug.");
                    return View(vm);
                }

                var novo = new Product
                {
                    CategoryId = vm.CategoryId,
                    Name = vm.Name,
                    Slug = vm.Slug,
                    Description = vm.Description,
                    Price = vm.Price,
                    Stock = vm.Stock,
                    Brand = vm.Brand,
                    Model = vm.Model,
                    Storage = vm.Storage,
                    Ram = vm.Ram,
                    Color = vm.Color,
                    Discount = vm.Discount,
                    ImageUrl = vm.ImageUrl,
                    IsActive = vm.IsActive,
                };
                await store.CreateProductAsync(novo, ct);
            }
            else
            {
                var atual = await store.GetProductByIdAsync(vm.Id.Value, ct);
                if (atual == null)
                    return NotFound();

                if (vm.Slug != atual.Slug)
                {
                    var duplicado = await store.GetProductBySlugAsync(vm.Slug, ct);
                    if (duplicado != null && duplicado.Id != vm.Id)
                    {
                        ModelState.AddModelError(nameof(vm.Slug), "Já existe outro produto com este slug.");
                        return View(vm);
                    }
                }

                await store.AtualizarProdutoAsync(vm.Id.Value, p =>
                {
                    p.CategoryId = vm.CategoryId;
                    p.Name = vm.Name;
                    p.Slug = vm.Slug;
                    p.Description = vm.Description;
                    p.Price = vm.Price;
                    p.Stock = vm.Stock;
                    p.Brand = vm.Brand;
                    p.Model = vm.Model;
                    p.Storage = vm.Storage;
                    p.Ram = vm.Ram;
                    p.Color = vm.Color;
                    p.Discount = vm.Discount;
                    p.ImageUrl = vm.ImageUrl;
                    p.IsActive = vm.IsActive;
                }, ct);
            }

            TempData["Msg"] = "Produto salvo.";
            return RedirectToAction(nameof(Produtos));
        }
        catch (Exception ex)
        {
            ModelState.AddModelError("", ex.Message);
            return View(vm);
        }
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> ProdutoExcluir(int id, CancellationToken ct)
    {
        try
        {
            var modo = await store.ExcluirOuDesativarProdutoAsync(id, ct);
            TempData["Msg"] = modo == "removido" ? "Produto removido." : "Produto desativado (há pedidos vinculados).";
        }
        catch (Exception ex)
        {
            TempData["Err"] = ex.Message;
        }

        return RedirectToAction(nameof(Produtos));
    }

    public async Task<IActionResult> Pedidos(string? status, CancellationToken ct)
    {
        var list = await store.AdminListarTodosPedidosAsync(status, ct);
        ViewBag.Status = status;
        return View(list);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> PedidoStatus(PedidoStatusInput input, CancellationToken ct)
    {
        await store.AtualizarStatusPedidoAsync(input.OrderId, input.Status, ct);
        TempData["Msg"] = "Status atualizado.";
        return RedirectToAction(nameof(Pedidos));
    }

    public async Task<IActionResult> Usuarios(CancellationToken ct)
    {
        var list = await store.AdminListarUsuariosAsync(ct);
        return View(list);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> UsuarioPapel(UsuarioPapelInput input, CancellationToken ct)
    {
        var solicitante = User.GetUserId();
        if (solicitante == null)
            return Challenge();

        try
        {
            await store.DefinirPapelUsuarioAsync(input.UserId, input.Role, solicitante.Value, ct);
            TempData["Msg"] = "Papel atualizado.";
        }
        catch (InvalidOperationException ex)
        {
            TempData["Err"] = ex.Message;
        }

        return RedirectToAction(nameof(Usuarios));
    }
}

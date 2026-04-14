using Alecell.Web.Models;
using Alecell.Web.Services;
using Alecell.Web.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Alecell.Web.Controllers;

[Authorize]
public class OrdersController(StoreService store) : Controller
{
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        var uid = User.GetUserId();
        if (uid == null)
            return Challenge();

        var orders = await store.GetOrdersByUserAsync(uid.Value, ct);
        return View(orders);
    }

    public async Task<IActionResult> Detail(int id, CancellationToken ct)
    {
        var uid = User.GetUserId();
        if (uid == null)
            return Challenge();

        var result = await store.GetOrderWithItemsAsync(id, ct);
        if (result == null)
            return NotFound();

        var (order, items) = result.Value;
        if (order.UserId != uid.Value && !User.IsAdmin())
            return Forbid();

        return View((Order: order, Items: items));
    }

    [HttpGet]
    public async Task<IActionResult> Checkout(CancellationToken ct)
    {
        var uid = User.GetUserId();
        if (uid == null)
            return Challenge();

        var (_, cartItems) = await store.GetCartWithItemsAsync(uid.Value, ct);
        if (cartItems.Count == 0)
        {
            TempData["Err"] = "Carrinho vazio.";
            return RedirectToAction("Index", "Cart");
        }

        decimal total = cartItems.Sum(x => x.Product.Price * x.Item.Quantity);
        ViewBag.Total = total;
        ViewBag.Parcelas = BuildParcelas(total);
        return View(new CheckoutViewModel());
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Checkout(CheckoutViewModel model, CancellationToken ct)
    {
        var uid = User.GetUserId();
        if (uid == null)
            return Challenge();

        if (!ModelState.IsValid)
        {
            var (_, cartItems) = await store.GetCartWithItemsAsync(uid.Value, ct);
            decimal total = cartItems.Sum(x => x.Product.Price * x.Item.Quantity);
            ViewBag.Total = total;
            ViewBag.Parcelas = BuildParcelas(total);
            return View(model);
        }

        try
        {
            var order = await store.CreateOrderAsync(
                uid.Value,
                model.Installments,
                model.PaymentMethod,
                model.DeliveryAddress.Trim(),
                User.Identity?.Name,
                User.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value,
                ct);

            TempData["Msg"] = $"Pedido #{order?.Id} registrado.";
            return RedirectToAction(nameof(Detail), new { id = order!.Id });
        }
        catch (InvalidOperationException ex)
        {
            ModelState.AddModelError("", ex.Message);
            var (_, cartItems) = await store.GetCartWithItemsAsync(uid.Value, ct);
            decimal total = cartItems.Sum(x => x.Product.Price * x.Item.Quantity);
            ViewBag.Total = total;
            ViewBag.Parcelas = BuildParcelas(total);
            return View(model);
        }
    }

    private static List<(int N, string Label, decimal Total)> BuildParcelas(decimal total)
    {
        var list = new List<(int N, string Label, decimal Total)>();
        for (var n = 1; n <= 12; n++)
        {
            var p = ParcelamentoService.Calcular(total, n);
            var label = n == 1
                ? $"À vista — R$ {p.TotalComJuros:F2}"
                : $"{n}x de R$ {p.ValorParcela:F2} (total R$ {p.TotalComJuros:F2})";
            list.Add((n, label, p.TotalComJuros));
        }

        return list;
    }
}

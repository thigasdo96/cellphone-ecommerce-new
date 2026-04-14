using Alecell.Web.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Alecell.Web.Controllers;

[Authorize]
public class CartController(StoreService store) : Controller
{
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        var uid = User.GetUserId();
        if (uid == null)
            return Challenge();

        var (_, items) = await store.GetCartWithItemsAsync(uid.Value, ct);
        return View(items);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Add(int productId, int quantity = 1, CancellationToken ct = default)
    {
        var uid = User.GetUserId();
        if (uid == null)
            return Challenge();

        try
        {
            await store.AddToCartAsync(uid.Value, productId, quantity, ct);
            TempData["Msg"] = "Produto adicionado ao carrinho.";
        }
        catch (InvalidOperationException ex)
        {
            TempData["Err"] = ex.Message;
        }

        return RedirectToAction(nameof(Index));
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Update(int cartItemId, int quantity, CancellationToken ct = default)
    {
        var uid = User.GetUserId();
        if (uid == null)
            return Challenge();

        try
        {
            await store.UpdateCartItemQuantityAsync(cartItemId, quantity, uid.Value, ct);
        }
        catch (InvalidOperationException ex)
        {
            TempData["Err"] = ex.Message;
        }

        return RedirectToAction(nameof(Index));
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Remove(int cartItemId, CancellationToken ct = default)
    {
        var uid = User.GetUserId();
        if (uid == null)
            return Challenge();

        try
        {
            await store.RemoveFromCartAsync(cartItemId, uid.Value, ct);
        }
        catch (InvalidOperationException ex)
        {
            TempData["Err"] = ex.Message;
        }

        return RedirectToAction(nameof(Index));
    }
}

using System.Security.Claims;
using Alecell.Web.Data;
using Alecell.Web.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;

namespace Alecell.Web.Services;

public class AccountService(AppDbContext db, IConfiguration config)
{
    private readonly string? _ownerOpenId = config["OwnerOpenId"];

    public async Task SignInAsync(HttpContext http, string openId, string? name, string? email, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(openId))
            throw new ArgumentException("OpenId é obrigatório.");

        var now = DateTime.UtcNow;
        var user = await db.Users.AsTracking().FirstOrDefaultAsync(u => u.OpenId == openId, ct);
        var role = "user";
        if (user == null)
        {
            if (!string.IsNullOrEmpty(_ownerOpenId) && openId == _ownerOpenId)
                role = "admin";

            user = new User
            {
                OpenId = openId.Trim(),
                Name = name,
                Email = email,
                LoginMethod = "mvc",
                Role = role,
                CreatedAt = now,
                UpdatedAt = now,
                LastSignedIn = now,
            };
            db.Users.Add(user);
            await db.SaveChangesAsync(ct);
        }
        else
        {
            if (!string.IsNullOrEmpty(name))
                user.Name = name;
            if (!string.IsNullOrEmpty(email))
                user.Email = email;
            user.LastSignedIn = now;
            user.UpdatedAt = now;
            if (!string.IsNullOrEmpty(_ownerOpenId) && openId == _ownerOpenId)
                user.Role = "admin";
            await db.SaveChangesAsync(ct);
        }

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.Name ?? ""),
            new(ClaimTypes.Email, user.Email ?? ""),
            new(ClaimTypes.Role, user.Role),
            new("OpenId", user.OpenId),
        };

        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        var principal = new ClaimsPrincipal(identity);
        await http.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            principal,
            new AuthenticationProperties { IsPersistent = true });
    }
}

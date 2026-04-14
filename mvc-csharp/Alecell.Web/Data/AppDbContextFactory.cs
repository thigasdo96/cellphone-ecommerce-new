using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Pomelo.EntityFrameworkCore.MySql.Infrastructure;

namespace Alecell.Web.Data;

/// <summary>
/// Permite <c>dotnet ef migrations add</c> sem MySQL em execução (versão do servidor fixa).
/// </summary>
public class AppDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<AppDbContext>();
        var serverVersion = new MySqlServerVersion(new Version(8, 0, 36));
        optionsBuilder.UseMySql(
            "Server=localhost;Port=3306;Database=alecell;User=root;Password=;",
            serverVersion);
        return new AppDbContext(optionsBuilder.Options);
    }
}

namespace Alecell.Web.Services;

/// <summary>
/// Parcelamento no sistema Price (1,99% a.m.) — mesma regra do Node (<c>server/parcelamento.ts</c>).
/// </summary>
public static class ParcelamentoService
{
    private const double TaxaMensal = 0.0199;

    public sealed record ResultadoParcelamento(decimal TotalComJuros, decimal ValorParcela, bool TemJuros);

    public static ResultadoParcelamento Calcular(decimal valorPrincipal, int numeroParcelas)
    {
        if (valorPrincipal < 0)
            throw new ArgumentException("Valor inválido");
        if (numeroParcelas is < 1 or > 12)
            throw new ArgumentException("Parcelas devem ser entre 1 e 12");

        if (numeroParcelas == 1)
            return new ResultadoParcelamento(valorPrincipal, valorPrincipal, TemJuros: false);

        double pv = (double)valorPrincipal;
        double i = TaxaMensal;
        int n = numeroParcelas;
        double umMaisI = Math.Pow(1 + i, n);
        double coeficiente = (i * umMaisI) / (umMaisI - 1);
        double valorParcela = pv * coeficiente;
        double totalComJuros = valorParcela * n;

        return new ResultadoParcelamento(
            (decimal)totalComJuros,
            (decimal)valorParcela,
            TemJuros: true);
    }
}

/**
 * Cálculo de parcelamento no sistema Price (parcelas fixas com juros compostos sobre o saldo).
 * Taxa mensal de referência: 1,99% a.m. — alinhado ao simulador da loja ALECELL.
 */
const TAXA_MENSAL = 0.0199;

export type ResultadoParcelamento = {
  totalComJuros: number;
  valorParcela: number;
  temJuros: boolean;
};

/**
 * Retorna o valor total com juros e o valor de cada parcela.
 * À vista (1x): sem juros.
 */
export function calcularParcelamentoPreco(
  valorPrincipal: number,
  numeroParcelas: number
): ResultadoParcelamento {
  if (valorPrincipal < 0 || Number.isNaN(valorPrincipal)) {
    throw new Error("Valor inválido");
  }
  if (numeroParcelas < 1 || numeroParcelas > 12) {
    throw new Error("Parcelas devem ser entre 1 e 12");
  }
  if (numeroParcelas === 1) {
    return {
      totalComJuros: valorPrincipal,
      valorParcela: valorPrincipal,
      temJuros: false,
    };
  }

  const i = TAXA_MENSAL;
  const n = numeroParcelas;
  // PMT = PV * [ i(1+i)^n / ((1+i)^n - 1) ]
  const umMaisI = Math.pow(1 + i, n);
  const coeficiente = (i * umMaisI) / (umMaisI - 1);
  const valorParcela = valorPrincipal * coeficiente;
  const totalComJuros = valorParcela * n;

  return {
    totalComJuros,
    valorParcela,
    temJuros: true,
  };
}

/** Rótulos em português para o status do pedido (valores no banco: inglês) */
export const rotuloStatusPedido: Record<string, string> = {
  pending: "Pendente",
  confirmed: "Processando",
  shipped: "Enviado",
  delivered: "Entregue",
  cancelled: "Cancelado",
};

/** Papel do usuário na interface */
export function rotuloPapelUsuario(role: string): string {
  return role === "admin" ? "Administrador" : "Cliente";
}

/** Gera slug simples a partir do nome (para o formulário de produto) */
export function gerarSlug(nome: string): string {
  return nome
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import AdminLayout from "./AdminLayout";
import { Plus, Pencil, Trash2 } from "lucide-react";

export default function AdminProdutos() {
  const utils = trpc.useUtils();
  const lista = trpc.admin.produtosListar.useQuery(undefined, { retry: false });
  const excluir = trpc.admin.produtoExcluir.useMutation({
    onSuccess: (data) => {
      utils.admin.produtosListar.invalidate();
      utils.products.list.invalidate();
      toast.success(
        data.modo === "removido" ? "Produto removido." : "Produto desativado (há vendas vinculadas)."
      );
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <AdminLayout titulo="Produtos">
      <div className="mb-6">
        <Link href="/admin/produtos/novo">
          <span className="btn-yellow px-4 py-2 rounded-xl text-sm font-bold inline-flex items-center gap-2 cursor-pointer">
            <Plus size={18} />
            Novo produto
          </span>
        </Link>
      </div>

      {lista.isLoading ? (
        <p style={{ color: "rgba(255,255,255,0.5)" }}>Carregando...</p>
      ) : (
        <div className="rounded-xl overflow-hidden border border-white/10">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: "rgba(0,255,0,0.08)" }}>
                <th className="text-left p-3 text-white/70">ID</th>
                <th className="text-left p-3 text-white/70">Nome</th>
                <th className="text-left p-3 text-white/70">Marca</th>
                <th className="text-left p-3 text-white/70">Categoria</th>
                <th className="text-left p-3 text-white/70">Preço</th>
                <th className="text-left p-3 text-white/70">Estoque</th>
                <th className="text-left p-3 text-white/70">Ativo</th>
                <th className="text-right p-3 text-white/70">Ações</th>
              </tr>
            </thead>
            <tbody>
              {(lista.data ?? []).map(({ produto, categoria }) => (
                <tr key={produto.id} className="border-t border-white/5">
                  <td className="p-3 text-white">{produto.id}</td>
                  <td className="p-3 text-white max-w-[200px] truncate">{produto.name}</td>
                  <td className="p-3" style={{ color: "rgba(255,255,255,0.75)" }}>
                    {produto.brand ?? "—"}
                  </td>
                  <td className="p-3" style={{ color: "rgba(255,255,255,0.75)" }}>
                    {categoria.name}
                  </td>
                  <td className="p-3 text-white">
                    R$ {parseFloat(produto.price).toFixed(2).replace(".", ",")}
                  </td>
                  <td className="p-3">{produto.stock}</td>
                  <td className="p-3">{produto.isActive ? "Sim" : "Não"}</td>
                  <td className="p-3 text-right">
                    <Link href={`/admin/produtos/${produto.id}/editar`}>
                      <button
                        type="button"
                        className="inline-flex p-1.5 rounded-lg mr-1"
                        style={{ color: "var(--brand-green)" }}
                        title="Editar"
                      >
                        <Pencil size={16} />
                      </button>
                    </Link>
                    <button
                      type="button"
                      className="inline-flex p-1.5 rounded-lg"
                      style={{ color: "rgba(255,100,100,0.85)" }}
                      title="Excluir / desativar"
                      onClick={() => {
                        if (window.confirm(`Remover o produto "${produto.name}"?`)) {
                          excluir.mutate({ id: produto.id });
                        }
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(lista.data?.length ?? 0) === 0 && (
            <p className="p-6 text-center" style={{ color: "rgba(255,255,255,0.4)" }}>
              Nenhum produto cadastrado.
            </p>
          )}
        </div>
      )}
    </AdminLayout>
  );
}

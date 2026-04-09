import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import AdminLayout from "./AdminLayout";
import { rotuloStatusPedido } from "./adminUtils";

export default function AdminDashboard() {
  const q = trpc.admin.dashboard.useQuery(undefined, { retry: false });

  return (
    <AdminLayout titulo="Dashboard">
      {q.isLoading ? (
        <p style={{ color: "rgba(255,255,255,0.5)" }}>Carregando estatísticas...</p>
      ) : q.error ? (
        <p className="text-red-400">{q.error.message}</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {[
              { label: "Produtos", valor: q.data?.totalProdutos ?? 0, cor: "var(--brand-green)" },
              { label: "Pedidos", valor: q.data?.totalPedidos ?? 0, cor: "var(--brand-yellow)" },
              { label: "Usuários", valor: q.data?.totalUsuarios ?? 0, cor: "rgba(100,200,255,0.9)" },
            ].map((c) => (
              <div
                key={c.label}
                className="rounded-2xl p-6"
                style={{
                  background: "linear-gradient(135deg, rgba(26,0,51,0.9) 0%, rgba(13,0,32,0.95) 100%)",
                  border: `1px solid ${c.cor}33`,
                }}
              >
                <p className="text-xs uppercase tracking-wider mb-1" style={{ color: "rgba(255,255,255,0.45)" }}>
                  {c.label}
                </p>
                <p className="text-3xl font-black" style={{ color: c.cor, fontFamily: "Orbitron, sans-serif" }}>
                  {c.valor}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-lg font-bold text-white mb-3" style={{ fontFamily: "Orbitron, sans-serif" }}>
                Últimos pedidos
              </h2>
              <div className="rounded-xl overflow-hidden border border-white/10">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: "rgba(0,255,0,0.08)" }}>
                      <th className="text-left p-2 text-white/70">#</th>
                      <th className="text-left p-2 text-white/70">Cliente</th>
                      <th className="text-left p-2 text-white/70">Total</th>
                      <th className="text-left p-2 text-white/70">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(q.data?.ultimosPedidos ?? []).map(({ order, clienteNome, clienteEmail }) => (
                      <tr key={order.id} className="border-t border-white/5">
                        <td className="p-2 text-white">{order.id}</td>
                        <td className="p-2" style={{ color: "rgba(255,255,255,0.75)" }}>
                          {clienteNome ?? clienteEmail ?? "—"}
                        </td>
                        <td className="p-2 text-white">
                          R$ {parseFloat(order.totalAmount).toFixed(2).replace(".", ",")}
                        </td>
                        <td className="p-2" style={{ color: "var(--brand-green)" }}>
                          {rotuloStatusPedido[order.status] ?? order.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(q.data?.ultimosPedidos?.length ?? 0) === 0 && (
                  <p className="p-4 text-center" style={{ color: "rgba(255,255,255,0.4)" }}>
                    Nenhum pedido ainda.
                  </p>
                )}
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-white mb-3" style={{ fontFamily: "Orbitron, sans-serif" }}>
                Estoque baixo (&lt; 5)
              </h2>
              <div className="rounded-xl overflow-hidden border border-white/10">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: "rgba(255,200,0,0.08)" }}>
                      <th className="text-left p-2 text-white/70">Produto</th>
                      <th className="text-left p-2 text-white/70">Estoque</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(q.data?.produtosEstoqueBaixo ?? []).map((p) => (
                      <tr key={p.id} className="border-t border-white/5">
                        <td className="p-2 text-white">{p.name}</td>
                        <td className="p-2 font-bold" style={{ color: "var(--brand-yellow)" }}>
                          {p.stock}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(q.data?.produtosEstoqueBaixo?.length ?? 0) === 0 && (
                  <p className="p-4 text-center" style={{ color: "rgba(255,255,255,0.4)" }}>
                    Nenhum produto com estoque crítico.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/admin/produtos">
              <span className="btn-neon px-4 py-2 rounded-lg text-sm cursor-pointer inline-block">
                Gerenciar produtos
              </span>
            </Link>
            <Link href="/admin/pedidos">
              <span className="btn-neon px-4 py-2 rounded-lg text-sm cursor-pointer inline-block">
                Ver todos os pedidos
              </span>
            </Link>
            <Link href="/admin/usuarios">
              <span className="btn-neon px-4 py-2 rounded-lg text-sm cursor-pointer inline-block">
                Usuários
              </span>
            </Link>
          </div>
        </>
      )}
    </AdminLayout>
  );
}

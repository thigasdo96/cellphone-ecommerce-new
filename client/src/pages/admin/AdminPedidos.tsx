import { Link } from "wouter";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AdminLayout from "./AdminLayout";
import { rotuloStatusPedido } from "./adminUtils";
import { Eye } from "lucide-react";

const STATUS_FILTRO = [
  { value: "", label: "Todos" },
  { value: "pending", label: "Pendente" },
  { value: "confirmed", label: "Processando" },
  { value: "shipped", label: "Enviado" },
  { value: "delivered", label: "Entregue" },
  { value: "cancelled", label: "Cancelado" },
] as const;

export default function AdminPedidos() {
  const [filtro, setFiltro] = useState<string>("");
  const lista = trpc.admin.pedidosListar.useQuery(
    filtro
      ? { status: filtro as "pending" | "confirmed" | "shipped" | "delivered" | "cancelled" }
      : undefined,
    { retry: false }
  );

  return (
    <AdminLayout titulo="Pedidos">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-white/60">Filtrar:</span>
        <select
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          className="rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
        >
          {STATUS_FILTRO.map((o) => (
            <option key={o.value || "all"} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {lista.isLoading ? (
        <p style={{ color: "rgba(255,255,255,0.5)" }}>Carregando...</p>
      ) : (
        <div className="rounded-xl overflow-hidden border border-white/10">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: "rgba(0,255,0,0.08)" }}>
                <th className="text-left p-3 text-white/70">ID</th>
                <th className="text-left p-3 text-white/70">Cliente</th>
                <th className="text-left p-3 text-white/70">Total</th>
                <th className="text-left p-3 text-white/70">Parcelas</th>
                <th className="text-left p-3 text-white/70">Status</th>
                <th className="text-left p-3 text-white/70">Data</th>
                <th className="text-right p-3 text-white/70">Ações</th>
              </tr>
            </thead>
            <tbody>
              {(lista.data ?? []).map(({ order, clienteNome, clienteEmail }) => (
                <tr key={order.id} className="border-t border-white/5">
                  <td className="p-3 text-white">{order.id}</td>
                  <td className="p-3 max-w-[180px] truncate" style={{ color: "rgba(255,255,255,0.85)" }}>
                    {clienteNome ?? clienteEmail ?? `#${order.userId}`}
                  </td>
                  <td className="p-3 text-white">
                    R$ {parseFloat(order.totalAmount).toFixed(2).replace(".", ",")}
                  </td>
                  <td className="p-3">{order.installments}x</td>
                  <td className="p-3" style={{ color: "var(--brand-green)" }}>
                    {rotuloStatusPedido[order.status] ?? order.status}
                  </td>
                  <td className="p-3 text-white/70">
                    {order.createdAt ? new Date(order.createdAt).toLocaleString("pt-BR") : "—"}
                  </td>
                  <td className="p-3 text-right">
                    <Link href={`/admin/pedidos/${order.id}`}>
                      <span
                        className="inline-flex items-center gap-1 text-xs cursor-pointer"
                        style={{ color: "var(--brand-yellow)" }}
                      >
                        <Eye size={14} />
                        Detalhes
                      </span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(lista.data?.length ?? 0) === 0 && (
            <p className="p-6 text-center" style={{ color: "rgba(255,255,255,0.4)" }}>
              Nenhum pedido encontrado.
            </p>
          )}
        </div>
      )}
    </AdminLayout>
  );
}

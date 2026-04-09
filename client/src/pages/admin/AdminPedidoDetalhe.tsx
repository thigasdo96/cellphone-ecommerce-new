import { useEffect, useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { toast } from "sonner";
import AdminLayout from "./AdminLayout";
import { rotuloStatusPedido } from "./adminUtils";

type DadosPedido = NonNullable<RouterOutputs["orders"]["detail"]>;

const STATUS_OPCOES = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export default function AdminPedidoDetalhe() {
  const [, params] = useRoute("/admin/pedidos/:orderId");
  const orderId = params?.orderId ? Number(params.orderId) : NaN;
  const utils = trpc.useUtils();

  const detalhe = trpc.orders.detail.useQuery(
    { orderId },
    { enabled: !Number.isNaN(orderId), retry: false }
  );

  const atualizar = trpc.admin.pedidoAtualizarStatus.useMutation({
    onSuccess: async () => {
      await utils.orders.detail.invalidate({ orderId });
      await utils.admin.pedidosListar.invalidate();
      await utils.admin.dashboard.invalidate();
      toast.success("Status atualizado.");
    },
    onError: (e) => toast.error(e.message),
  });

  const [statusLocal, setStatusLocal] = useState<string>("");

  const pedidoCarregado = detalhe.data?.order;
  useEffect(() => {
    if (pedidoCarregado?.status) setStatusLocal(pedidoCarregado.status);
  }, [pedidoCarregado?.status]);

  if (Number.isNaN(orderId)) {
    return (
      <AdminLayout titulo="Pedido">
        <p className="text-white">ID inválido.</p>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout titulo={`Pedido #${orderId}`}>
      {detalhe.isLoading ? (
        <p style={{ color: "rgba(255,255,255,0.5)" }}>Carregando...</p>
      ) : detalhe.error || !detalhe.data ? (
        <p className="text-red-400">{detalhe.error?.message ?? "Pedido não encontrado."}</p>
      ) : (
        <PedidoDetalheCorpo
          orderId={orderId}
          data={detalhe.data}
          statusLocal={statusLocal}
          setStatusLocal={setStatusLocal}
          atualizar={atualizar}
        />
      )}
    </AdminLayout>
  );
}

function PedidoDetalheCorpo({
  orderId,
  data,
  statusLocal,
  setStatusLocal,
  atualizar,
}: {
  orderId: number;
  data: DadosPedido;
  statusLocal: string;
  setStatusLocal: (v: string) => void;
  atualizar: ReturnType<typeof trpc.admin.pedidoAtualizarStatus.useMutation>;
}) {
  const pedido = data.order;
  return (
    <>
      <div
        className="rounded-xl p-4 mb-6 space-y-2 text-sm"
        style={{
          background: "linear-gradient(135deg, rgba(26,0,51,0.8) 0%, rgba(13,0,32,0.9) 100%)",
          border: "1px solid rgba(0,255,0,0.15)",
        }}
      >
        <p className="text-white">
          <strong>Total:</strong> R${" "}
          {parseFloat(pedido.totalAmount).toFixed(2).replace(".", ",")}
        </p>
        <p className="text-white/80">
          <strong>Parcelas:</strong> {pedido.installments}x de R${" "}
          {parseFloat(pedido.installmentValue ?? "0")
            .toFixed(2)
            .replace(".", ",")}
        </p>
        <p className="text-white/80">
          <strong>Pagamento:</strong> {pedido.paymentMethod}
        </p>
        {pedido.deliveryAddress ? (
          <p className="text-white/80">
            <strong>Entrega:</strong> {pedido.deliveryAddress}
          </p>
        ) : null}
        <p className="text-white/80">
          <strong>Data:</strong>{" "}
          {pedido.createdAt ? new Date(pedido.createdAt).toLocaleString("pt-BR") : "—"}
        </p>
      </div>

      <h3 className="text-white font-bold mb-2">Itens</h3>
      <div className="rounded-xl overflow-hidden border border-white/10 mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: "rgba(0,255,0,0.08)" }}>
              <th className="text-left p-2 text-white/70">Produto</th>
              <th className="text-left p-2 text-white/70">Qtd</th>
              <th className="text-left p-2 text-white/70">Preço unit.</th>
              <th className="text-left p-2 text-white/70">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr key={item.id} className="border-t border-white/5">
                <td className="p-2 text-white">{item.product.name}</td>
                <td className="p-2">{item.quantity}</td>
                <td className="p-2">
                  R$ {parseFloat(item.unitPrice).toFixed(2).replace(".", ",")}
                </td>
                <td className="p-2">
                  R${" "}
                  {(parseFloat(item.unitPrice) * item.quantity).toFixed(2).replace(".", ",")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-end gap-3 mb-6">
        <div>
          <label className="block text-xs text-white/60 mb-1">Novo status</label>
          <select
            value={statusLocal}
            onChange={(e) => setStatusLocal(e.target.value)}
            className="rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
          >
            {STATUS_OPCOES.map((s) => (
              <option key={s} value={s}>
                {rotuloStatusPedido[s]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="btn-yellow px-4 py-2 rounded-xl text-sm font-bold"
          disabled={atualizar.isPending || statusLocal === pedido.status}
          onClick={() =>
            atualizar.mutate({
              orderId,
              status: statusLocal as (typeof STATUS_OPCOES)[number],
            })
          }
        >
          Atualizar status
        </button>
      </div>

      <Link href="/admin/pedidos">
        <span className="text-sm cursor-pointer" style={{ color: "var(--brand-green)" }}>
          ← Voltar à lista
        </span>
      </Link>
    </>
  );
}

import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Package, ArrowLeft, Clock, CheckCircle, Truck, XCircle } from "lucide-react";

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  pending: { label: "Pendente", color: "rgba(255,200,0,0.8)", icon: <Clock size={14} /> },
  confirmed: { label: "Confirmado", color: "var(--brand-green)", icon: <CheckCircle size={14} /> },
  shipped: { label: "Enviado", color: "rgba(100,180,255,0.8)", icon: <Truck size={14} /> },
  delivered: { label: "Entregue", color: "var(--brand-green)", icon: <CheckCircle size={14} /> },
  cancelled: { label: "Cancelado", color: "rgba(255,80,80,0.8)", icon: <XCircle size={14} /> },
};

export default function Pedidos() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const ordersQuery = trpc.orders.list.useQuery(undefined, { enabled: isAuthenticated });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-sm mx-auto p-8">
          <Package size={64} className="mx-auto mb-4" style={{ color: "rgba(255,255,255,0.2)" }} />
          <h2 className="text-xl font-bold text-white mb-2">Faça login para ver seus pedidos</h2>
          <a href={getLoginUrl()} className="inline-block btn-neon px-8 py-3 rounded-xl font-semibold mt-4">
            Entrar / Cadastrar
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8">
      <div className="container max-w-2xl">
        <div className="flex items-center gap-4 mb-8">
          <button className="p-2 rounded-lg" style={{ color: "rgba(255,255,255,0.5)" }} onClick={() => navigate("/")}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1
              className="text-3xl font-black text-white"
              style={{ fontFamily: "Orbitron, sans-serif" }}
            >
              MEUS PEDIDOS
            </h1>
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
              {ordersQuery.data?.length ?? 0} pedido{(ordersQuery.data?.length ?? 0) !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {ordersQuery.isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="rounded-2xl animate-pulse"
                style={{ height: 100, background: "rgba(255,255,255,0.05)" }}
              />
            ))}
          </div>
        ) : ordersQuery.data?.length === 0 ? (
          <div className="text-center py-20">
            <Package size={80} className="mx-auto mb-6" style={{ color: "rgba(255,255,255,0.1)" }} />
            <h2 className="text-xl font-bold text-white mb-2">Nenhum pedido ainda</h2>
            <p className="text-sm mb-6" style={{ color: "rgba(255,255,255,0.4)" }}>
              Seus pedidos aparecerão aqui após a compra.
            </p>
            <button className="btn-neon px-8 py-3 rounded-xl font-semibold" onClick={() => navigate("/catalogo")}>
              Fazer Primeira Compra
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {ordersQuery.data?.map((order) => {
              const status = statusConfig[order.status] ?? statusConfig.pending;
              return (
                <div
                  key={order.id}
                  className="p-5 rounded-2xl"
                  style={{
                    background: "linear-gradient(135deg, rgba(26,0,51,0.8) 0%, rgba(13,0,32,0.9) 100%)",
                    border: "1px solid rgba(0,255,0,0.15)",
                  }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="font-bold text-white">Pedido #{order.id}</p>
                      <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
                        {new Date(order.createdAt).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <div
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold"
                      style={{
                        background: `${status.color}18`,
                        border: `1px solid ${status.color}40`,
                        color: status.color,
                      }}
                    >
                      {status.icon}
                      {status.label}
                    </div>
                  </div>
                  {order.deliveryAddress ? (
                    <p className="text-xs mb-3 leading-relaxed" style={{ color: "rgba(255,255,255,0.45)" }}>
                      📍 {order.deliveryAddress}
                    </p>
                  ) : null}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
                        {order.installments}x de R${" "}
                        {parseFloat(order.installmentValue ?? "0")
                          .toFixed(2)
                          .replace(".", ",")}
                      </p>
                    </div>
                    <p
                      className="text-xl font-black"
                      style={{ color: "var(--brand-green)", fontFamily: "Orbitron, sans-serif" }}
                    >
                      R$ {parseFloat(order.totalAmount).toFixed(2).replace(".", ",")}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

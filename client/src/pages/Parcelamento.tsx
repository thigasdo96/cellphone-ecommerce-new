import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";
import { CreditCard, Check, ArrowLeft, ShoppingBag } from "lucide-react";

export default function Parcelamento() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [selectedInstallments, setSelectedInstallments] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("credit_card");
  const [confirmed, setConfirmed] = useState(false);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [enderecoEntrega, setEnderecoEntrega] = useState("");
  const utils = trpc.useUtils();

  const cartQuery = trpc.cart.get.useQuery(undefined, { enabled: isAuthenticated });
  const items = cartQuery.data?.items ?? [];
  const total = items.reduce(
    (acc, item) => acc + parseFloat(item.product.price) * item.quantity,
    0
  );

  const installmentsQuery = trpc.installments.calculate.useQuery(
    { total },
    { enabled: total > 0 }
  );

  const createOrder = trpc.orders.create.useMutation({
    onSuccess: (data) => {
      utils.cart.get.invalidate();
      setOrderId(data.orderId ?? null);
      setConfirmed(true);
      toast.success("Pedido realizado com sucesso!", {
        style: {
          background: "rgba(13,0,32,0.98)",
          border: "1px solid rgba(0,255,0,0.4)",
          color: "#fff",
        },
      });
    },
    onError: (err) => toast.error(err.message),
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-sm mx-auto p-8">
          <CreditCard size={64} className="mx-auto mb-4" style={{ color: "rgba(255,255,255,0.2)" }} />
          <h2 className="text-xl font-bold text-white mb-2">Faça login para continuar</h2>
          <a href={getLoginUrl()} className="inline-block btn-neon px-8 py-3 rounded-xl font-semibold mt-4">
            Entrar / Cadastrar
          </a>
        </div>
      </div>
    );
  }

  if (confirmed) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div
          className="text-center max-w-md mx-auto p-10 rounded-2xl"
          style={{
            background: "linear-gradient(135deg, rgba(26,0,51,0.95) 0%, rgba(13,0,32,0.98) 100%)",
            border: "1px solid rgba(0,255,0,0.3)",
            boxShadow: "0 0 40px rgba(0,255,0,0.1)",
          }}
        >
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 neon-pulse"
            style={{ background: "rgba(0,255,0,0.15)", border: "2px solid var(--brand-green)" }}
          >
            <Check size={36} style={{ color: "var(--brand-green)" }} />
          </div>
          <h2
            className="text-2xl font-black mb-2"
            style={{ fontFamily: "Orbitron, sans-serif", color: "var(--brand-green)" }}
          >
            PEDIDO CONFIRMADO!
          </h2>
          {orderId && (
            <p className="text-sm mb-2" style={{ color: "rgba(255,255,255,0.5)" }}>
              Pedido #{orderId}
            </p>
          )}
          <p className="mb-6" style={{ color: "rgba(255,255,255,0.6)", lineHeight: 1.7 }}>
            Seu pedido foi recebido com sucesso. Você receberá uma confirmação em breve.
          </p>
          <div className="flex gap-3 justify-center">
            <button className="btn-neon px-6 py-2.5 rounded-xl font-semibold text-sm" onClick={() => navigate("/pedidos")}>
              Meus Pedidos
            </button>
            <button
              className="px-6 py-2.5 rounded-xl font-semibold text-sm transition-all"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.15)",
                color: "rgba(255,255,255,0.7)",
              }}
              onClick={() => navigate("/catalogo")}
            >
              Continuar Comprando
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <ShoppingBag size={64} className="mx-auto mb-4" style={{ color: "rgba(255,255,255,0.2)" }} />
          <p className="text-lg font-bold text-white mb-4">Carrinho vazio</p>
          <button className="btn-neon px-6 py-2.5 rounded-xl text-sm" onClick={() => navigate("/catalogo")}>Ver Catálogo</button>
        </div>
      </div>
    );
  }

  const selectedOption = installmentsQuery.data?.find(
    (o) => o.installments === selectedInstallments
  );

  return (
    <div className="min-h-screen py-8">
      <div className="container max-w-3xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button className="p-2 rounded-lg" style={{ color: "rgba(255,255,255,0.5)" }} onClick={() => navigate("/carrinho")}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1
              className="text-3xl font-black text-white"
              style={{ fontFamily: "Orbitron, sans-serif" }}
            >
              PAGAMENTO
            </h1>
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
              Escolha a forma de pagamento
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left: Payment Options */}
          <div className="space-y-6">
            {/* Payment Method */}
            <div
              className="rounded-2xl p-5"
              style={{
                background: "linear-gradient(135deg, rgba(26,0,51,0.8) 0%, rgba(13,0,32,0.9) 100%)",
                border: "1px solid rgba(0,255,0,0.15)",
              }}
            >
              <h3
                className="font-bold mb-4 text-sm uppercase tracking-wider"
                style={{ color: "var(--brand-green)" }}
              >
                Método de Pagamento
              </h3>
              <div className="space-y-2">
                {[
                  { value: "credit_card", label: "Cartão de Crédito", icon: "💳" },
                  { value: "debit_card", label: "Cartão de Débito", icon: "💳" },
                  { value: "pix", label: "PIX", icon: "⚡" },
                  { value: "boleto", label: "Boleto Bancário", icon: "📄" },
                ].map((method) => (
                  <button
                    key={method.value}
                    onClick={() => setPaymentMethod(method.value)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl transition-all text-left"
                    style={
                      paymentMethod === method.value
                        ? {
                            background: "rgba(0,255,0,0.1)",
                            border: "1px solid rgba(0,255,0,0.4)",
                          }
                        : {
                            background: "rgba(255,255,255,0.03)",
                            border: "1px solid rgba(255,255,255,0.08)",
                          }
                    }
                  >
                    <span style={{ fontSize: "1.2rem" }}>{method.icon}</span>
                    <span
                      className="text-sm font-medium"
                      style={{
                        color:
                          paymentMethod === method.value
                            ? "var(--brand-green)"
                            : "rgba(255,255,255,0.7)",
                      }}
                    >
                      {method.label}
                    </span>
                    {paymentMethod === method.value && (
                      <Check
                        size={16}
                        className="ml-auto"
                        style={{ color: "var(--brand-green)" }}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Installments */}
            {(paymentMethod === "credit_card") && (
              <div
                className="rounded-2xl p-5"
                style={{
                  background: "linear-gradient(135deg, rgba(26,0,51,0.8) 0%, rgba(13,0,32,0.9) 100%)",
                  border: "1px solid rgba(255,255,0,0.2)",
                }}
              >
                <h3
                  className="font-bold mb-4 text-sm uppercase tracking-wider"
                  style={{ color: "var(--brand-yellow)" }}
                >
                  Parcelamento
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {installmentsQuery.data?.map((opt) => (
                    <button
                      key={opt.installments}
                      onClick={() => setSelectedInstallments(opt.installments)}
                      className="p-2.5 rounded-xl text-center transition-all"
                      style={
                        selectedInstallments === opt.installments
                          ? {
                              background: "rgba(0,255,0,0.12)",
                              border: "1.5px solid var(--brand-green)",
                            }
                          : {
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                            }
                      }
                    >
                      <p
                        className="text-base font-black"
                        style={{
                          color:
                            selectedInstallments === opt.installments
                              ? "var(--brand-green)"
                              : "white",
                        }}
                      >
                        {opt.installments}x
                      </p>
                      <p className="text-xs" style={{ color: "rgba(255,255,255,0.55)" }}>
                        R$ {opt.installmentValue.toFixed(2).replace(".", ",")}
                      </p>
                      {!opt.hasInterest && (
                        <p className="text-xs" style={{ color: "rgba(0,255,0,0.6)", fontSize: "0.6rem" }}>
                          s/ juros
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Order Summary */}
          <div>
            <div
              className="rounded-2xl p-5 sticky top-24"
              style={{
                background: "linear-gradient(135deg, rgba(26,0,51,0.9) 0%, rgba(13,0,32,0.95) 100%)",
                border: "1px solid rgba(0,255,0,0.25)",
              }}
            >
              <h3
                className="font-bold mb-4 text-sm uppercase tracking-wider"
                style={{ color: "var(--brand-green)" }}
              >
                Resumo do Pedido
              </h3>

              <div className="space-y-2 mb-4">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between text-xs">
                    <span className="truncate flex-1 mr-2" style={{ color: "rgba(255,255,255,0.55)" }}>
                      {item.product.name} x{item.quantity}
                    </span>
                    <span className="text-white font-semibold whitespace-nowrap">
                      R$ {(parseFloat(item.product.price) * item.quantity).toFixed(2).replace(".", ",")}
                    </span>
                  </div>
                ))}
              </div>

              <div
                className="pt-4 mb-4"
                style={{ borderTop: "1px solid rgba(0,255,0,0.15)" }}
              >
                <div className="flex justify-between text-sm mb-1">
                  <span style={{ color: "rgba(255,255,255,0.5)" }}>Subtotal</span>
                  <span className="text-white">R$ {total.toFixed(2).replace(".", ",")}</span>
                </div>
                {selectedOption?.hasInterest && (
                  <div className="flex justify-between text-sm mb-1">
                    <span style={{ color: "rgba(255,255,255,0.5)" }}>Juros</span>
                    <span style={{ color: "rgba(255,200,0,0.8)" }}>
                      + R$ {(selectedOption.totalAmount - total).toFixed(2).replace(".", ",")}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center mt-3">
                  <span className="font-bold text-white">Total</span>
                  <span
                    className="text-xl font-black"
                    style={{
                      color: "var(--brand-green)",
                      textShadow: "0 0 8px rgba(0,255,0,0.4)",
                      fontFamily: "Orbitron, sans-serif",
                    }}
                  >
                    R$ {(selectedOption?.totalAmount ?? total).toFixed(2).replace(".", ",")}
                  </span>
                </div>
                {paymentMethod === "credit_card" && selectedOption && (
                  <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.35)" }}>
                    {selectedOption.installments}x de R${" "}
                    {selectedOption.installmentValue.toFixed(2).replace(".", ",")}
                    {selectedOption.hasInterest ? " c/ juros" : " sem juros"}
                  </p>
                )}
              </div>

              <div className="mb-4">
                <label
                  className="block text-xs font-bold mb-2 uppercase tracking-wider"
                  style={{ color: "var(--brand-green)" }}
                >
                  Endereço de entrega
                </label>
                <textarea
                  value={enderecoEntrega}
                  onChange={(e) => setEnderecoEntrega(e.target.value)}
                  rows={3}
                  placeholder="Rua, número, bairro, cidade, CEP..."
                  className="w-full rounded-xl px-3 py-2 text-sm outline-none resize-none"
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(0,255,0,0.2)",
                    color: "white",
                  }}
                />
              </div>

              <button
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold btn-yellow"
                onClick={() =>
                  createOrder.mutate({
                    installments: paymentMethod === "credit_card" ? selectedInstallments : 1,
                    paymentMethod,
                    deliveryAddress: enderecoEntrega.trim(),
                  })
                }
                disabled={createOrder.isPending}
              >
                <CreditCard size={18} />
                {createOrder.isPending ? "Processando..." : "Confirmar Pedido"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

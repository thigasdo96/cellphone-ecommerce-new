import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft, CreditCard } from "lucide-react";

export default function Carrinho() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  const cartQuery = trpc.cart.get.useQuery(undefined, { enabled: isAuthenticated });

  const updateQty = trpc.cart.updateQuantity.useMutation({
    onSuccess: () => utils.cart.get.invalidate(),
  });
  const removeItem = trpc.cart.remove.useMutation({
    onSuccess: () => {
      utils.cart.get.invalidate();
      toast.success("Item removido do carrinho");
    },
  });
  const clearCart = trpc.cart.clear.useMutation({
    onSuccess: () => utils.cart.get.invalidate(),
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-sm mx-auto p-8">
          <ShoppingBag size={64} className="mx-auto mb-4" style={{ color: "rgba(255,255,255,0.2)" }} />
          <h2 className="text-xl font-bold text-white mb-2">Faça login para ver seu carrinho</h2>
          <p className="text-sm mb-6" style={{ color: "rgba(255,255,255,0.5)" }}>
            Entre na sua conta para adicionar produtos e finalizar compras.
          </p>
          <a
            href={getLoginUrl()}
            className="inline-block btn-neon px-8 py-3 rounded-xl font-semibold"
          >
            Entrar / Cadastrar
          </a>
        </div>
      </div>
    );
  }

  const items = cartQuery.data?.items ?? [];
  const total = items.reduce(
    (acc, item) => acc + parseFloat(item.product.price) * item.quantity,
    0
  );

  return (
    <div className="min-h-screen py-8">
      <div className="container">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/catalogo">
            <button className="p-2 rounded-lg" style={{ color: "rgba(255,255,255,0.5)" }}>
              <ArrowLeft size={20} />
            </button>
          </Link>
          <div>
            <h1
              className="text-3xl font-black text-white"
              style={{ fontFamily: "Orbitron, sans-serif" }}
            >
              CARRINHO
            </h1>
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
              {items.length} item{items.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-20">
            <ShoppingBag size={80} className="mx-auto mb-6" style={{ color: "rgba(255,255,255,0.1)" }} />
            <h2 className="text-xl font-bold text-white mb-2">Seu carrinho está vazio</h2>
            <p className="text-sm mb-6" style={{ color: "rgba(255,255,255,0.4)" }}>
              Adicione produtos para começar suas compras.
            </p>
            <Link href="/catalogo">
              <button className="btn-neon px-8 py-3 rounded-xl font-semibold">
                Ver Catálogo
              </button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Items List */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => {
                const price = parseFloat(item.product.price);
                return (
                  <div
                    key={item.id}
                    className="flex gap-4 p-4 rounded-2xl"
                    style={{
                      background: "linear-gradient(135deg, rgba(26,0,51,0.8) 0%, rgba(13,0,32,0.9) 100%)",
                      border: "1px solid rgba(0,255,0,0.15)",
                    }}
                  >
                    {/* Image */}
                    <div
                      className="flex-shrink-0 rounded-xl overflow-hidden flex items-center justify-center"
                      style={{
                        width: 90,
                        height: 90,
                        background: "rgba(45,0,82,0.4)",
                        border: "1px solid rgba(0,255,0,0.1)",
                      }}
                    >
                      {item.product.imageUrl ? (
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span style={{ fontSize: "2.5rem" }}>📱</span>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <Link href={`/produto/${item.product.slug}`}>
                        <p
                          className="font-semibold text-sm leading-tight mb-1 hover:text-neon transition-colors"
                          style={{ color: "rgba(255,255,255,0.9)" }}
                        >
                          {item.product.name}
                        </p>
                      </Link>
                      {item.product.storage && (
                        <p className="text-xs mb-2" style={{ color: "rgba(255,255,255,0.4)" }}>
                          {item.product.storage}
                          {item.product.ram ? ` · ${item.product.ram}` : ""}
                        </p>
                      )}
                      <p
                        className="text-lg font-black"
                        style={{ color: "var(--brand-green)", textShadow: "0 0 6px rgba(0,255,0,0.3)" }}
                      >
                        R$ {(price * item.quantity).toFixed(2).replace(".", ",")}
                      </p>
                      <p className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
                        R$ {price.toFixed(2).replace(".", ",")} cada
                      </p>
                    </div>

                    {/* Quantity & Remove */}
                    <div className="flex flex-col items-end justify-between">
                      <button
                        onClick={() => removeItem.mutate({ cartItemId: item.id })}
                        className="p-1.5 rounded-lg transition-all"
                        style={{ color: "rgba(255,80,80,0.7)" }}
                      >
                        <Trash2 size={16} />
                      </button>
                      <div
                        className="flex items-center gap-2 rounded-xl overflow-hidden"
                        style={{ border: "1px solid rgba(0,255,0,0.25)" }}
                      >
                        <button
                          className="p-2 transition-all"
                          style={{ color: "var(--brand-green)", background: "rgba(0,255,0,0.05)" }}
                          onClick={() =>
                            updateQty.mutate({ cartItemId: item.id, quantity: item.quantity - 1 })
                          }
                        >
                          <Minus size={14} />
                        </button>
                        <span className="px-2 text-sm font-bold text-white w-6 text-center">
                          {item.quantity}
                        </span>
                        <button
                          className="p-2 transition-all"
                          style={{ color: "var(--brand-green)", background: "rgba(0,255,0,0.05)" }}
                          onClick={() =>
                            updateQty.mutate({ cartItemId: item.id, quantity: item.quantity + 1 })
                          }
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Clear Cart */}
              <button
                className="text-sm transition-all"
                style={{ color: "rgba(255,80,80,0.6)" }}
                onClick={() => clearCart.mutate()}
              >
                Limpar carrinho
              </button>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div
                className="rounded-2xl p-6 sticky top-24"
                style={{
                  background: "linear-gradient(135deg, rgba(26,0,51,0.9) 0%, rgba(13,0,32,0.95) 100%)",
                  border: "1px solid rgba(0,255,0,0.25)",
                }}
              >
                <h2
                  className="text-lg font-bold mb-6"
                  style={{ fontFamily: "Orbitron, sans-serif", color: "white" }}
                >
                  RESUMO
                </h2>

                <div className="space-y-3 mb-6">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span
                        className="truncate flex-1 mr-2"
                        style={{ color: "rgba(255,255,255,0.6)" }}
                      >
                        {item.product.name} x{item.quantity}
                      </span>
                      <span className="text-white font-semibold whitespace-nowrap">
                        R$ {(parseFloat(item.product.price) * item.quantity).toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                  ))}
                </div>

                <div
                  className="pt-4 mb-6"
                  style={{ borderTop: "1px solid rgba(0,255,0,0.15)" }}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-white">Total</span>
                    <span
                      className="text-2xl font-black"
                      style={{
                        color: "var(--brand-green)",
                        textShadow: "0 0 8px rgba(0,255,0,0.4)",
                        fontFamily: "Orbitron, sans-serif",
                      }}
                    >
                      R$ {total.toFixed(2).replace(".", ",")}
                    </span>
                  </div>
                  <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.35)" }}>
                    ou 12x de R$ {(total / 12).toFixed(2).replace(".", ",")}
                  </p>
                </div>

                <button
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold btn-yellow"
                  onClick={() => navigate("/parcelamento")}
                >
                  <CreditCard size={18} />
                  Finalizar Compra
                </button>

                <Link href="/catalogo">
                  <button
                    className="w-full mt-3 py-3 rounded-xl text-sm font-semibold transition-all"
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      color: "rgba(255,255,255,0.6)",
                    }}
                  >
                    Continuar Comprando
                  </button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

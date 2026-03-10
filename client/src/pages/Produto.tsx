import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";
import { ShoppingCart, Star, ArrowLeft, Package, Cpu, HardDrive, Palette } from "lucide-react";
import { useState } from "react";

export default function Produto() {
  const { slug } = useParams<{ slug: string }>();
  const { isAuthenticated, user } = useAuth();
  const [, navigate] = useLocation();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const utils = trpc.useUtils();

  const productQuery = trpc.products.detail.useQuery({ slug: slug ?? "" });
  const reviewsQuery = trpc.products.reviews.useQuery(
    { productId: productQuery.data?.id ?? 0 },
    { enabled: !!productQuery.data?.id }
  );
  const installmentsQuery = trpc.installments.calculate.useQuery(
    { total: parseFloat(productQuery.data?.price ?? "0") },
    { enabled: !!productQuery.data }
  );

  const addToCart = trpc.cart.add.useMutation({
    onSuccess: () => {
      utils.cart.get.invalidate();
      toast.success("Adicionado ao carrinho!", {
        style: {
          background: "rgba(13,0,32,0.98)",
          border: "1px solid rgba(0,255,0,0.4)",
          color: "#fff",
        },
      });
    },
  });

  const addReview = trpc.products.addReview.useMutation({
    onSuccess: () => {
      utils.products.reviews.invalidate({ productId: productQuery.data?.id });
      setComment("");
      toast.success("Avaliação enviada!");
    },
  });

  if (productQuery.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div
            className="w-12 h-12 rounded-full border-2 animate-spin mx-auto mb-4"
            style={{ borderColor: "var(--brand-green)", borderTopColor: "transparent" }}
          />
          <p style={{ color: "rgba(255,255,255,0.5)" }}>Carregando produto...</p>
        </div>
      </div>
    );
  }

  if (!productQuery.data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-2xl mb-4">😕</p>
          <p style={{ color: "rgba(255,255,255,0.6)" }}>Produto não encontrado</p>
          <button className="mt-4 btn-neon px-6 py-2 rounded-xl text-sm" onClick={() => navigate("/catalogo")}>
            Voltar ao Catálogo
          </button>
        </div>
      </div>
    );
  }

  const product = productQuery.data;
  const price = parseFloat(product.price);
  const discountedPrice =
    product.discount && product.discount > 0 ? price * (1 - product.discount / 100) : price;
  const avgRating =
    reviewsQuery.data && reviewsQuery.data.length > 0
      ? reviewsQuery.data.reduce((acc, r) => acc + r.rating, 0) / reviewsQuery.data.length
      : 0;

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast("Faça login para adicionar ao carrinho", {
        action: { label: "Entrar", onClick: () => (window.location.href = getLoginUrl()) },
        style: {
          background: "rgba(13,0,32,0.98)",
          border: "1px solid rgba(0,255,0,0.4)",
          color: "#fff",
        },
      });
      return;
    }
    addToCart.mutate({ productId: product.id, quantity: 1 });
  };

  return (
    <div className="min-h-screen py-8">
      <div className="container">
        {/* Back */}
        <button
          className="flex items-center gap-2 mb-6 text-sm transition-all"
          style={{ color: "rgba(255,255,255,0.5)" }}
          onClick={() => navigate("/catalogo")}
        >
          <ArrowLeft size={16} />
          Voltar ao Catálogo
        </button>

        {/* Product Main */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-12">
          {/* Image */}
          <div
            className="rounded-2xl overflow-hidden flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, rgba(45,0,82,0.4) 0%, rgba(13,0,32,0.6) 100%)",
              border: "1px solid rgba(0,255,0,0.2)",
              minHeight: 380,
            }}
          >
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover max-h-96"
              />
            ) : (
              <span style={{ fontSize: "8rem" }}>📱</span>
            )}
          </div>

          {/* Info */}
          <div>
            {product.brand && (
              <p
                className="text-sm font-bold uppercase tracking-widest mb-2"
                style={{ color: "var(--brand-green)" }}
              >
                {product.brand}
              </p>
            )}
            <h1
              className="text-2xl md:text-3xl font-black text-white mb-3 leading-tight"
              style={{ fontFamily: "Orbitron, sans-serif" }}
            >
              {product.name}
            </h1>

            {/* Rating */}
            {avgRating > 0 && (
              <div className="flex items-center gap-2 mb-4">
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={16}
                      fill={s <= Math.round(avgRating) ? "var(--brand-yellow)" : "transparent"}
                      style={{
                        color:
                          s <= Math.round(avgRating) ? "var(--brand-yellow)" : "rgba(255,255,255,0.2)",
                      }}
                    />
                  ))}
                </div>
                <span className="text-sm" style={{ color: "rgba(255,255,255,0.5)" }}>
                  ({reviewsQuery.data?.length} avaliações)
                </span>
              </div>
            )}

            {/* Price */}
            <div className="mb-6">
              {product.discount && product.discount > 0 && (
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className="text-base line-through"
                    style={{ color: "rgba(255,255,255,0.35)" }}
                  >
                    R$ {price.toFixed(2).replace(".", ",")}
                  </span>
                  <span className="badge-discount">{product.discount}% OFF</span>
                </div>
              )}
              <p
                className="text-4xl font-black"
                style={{
                  color: "var(--brand-green)",
                  textShadow: "0 0 12px rgba(0,255,0,0.4)",
                  fontFamily: "Orbitron, sans-serif",
                }}
              >
                R$ {discountedPrice.toFixed(2).replace(".", ",")}
              </p>
              <p className="text-sm mt-1" style={{ color: "rgba(255,255,255,0.4)" }}>
                ou 12x de R$ {(discountedPrice / 12).toFixed(2).replace(".", ",")} sem juros
              </p>
            </div>

            {/* Specs */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              {product.storage && (
                <div
                  className="flex items-center gap-2 p-3 rounded-xl"
                  style={{
                    background: "rgba(0,255,0,0.06)",
                    border: "1px solid rgba(0,255,0,0.15)",
                  }}
                >
                  <HardDrive size={16} style={{ color: "var(--brand-green)" }} />
                  <div>
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Armazenamento</p>
                    <p className="text-sm font-semibold text-white">{product.storage}</p>
                  </div>
                </div>
              )}
              {product.ram && (
                <div
                  className="flex items-center gap-2 p-3 rounded-xl"
                  style={{
                    background: "rgba(0,255,0,0.06)",
                    border: "1px solid rgba(0,255,0,0.15)",
                  }}
                >
                  <Cpu size={16} style={{ color: "var(--brand-green)" }} />
                  <div>
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>RAM</p>
                    <p className="text-sm font-semibold text-white">{product.ram}</p>
                  </div>
                </div>
              )}
              {product.color && (
                <div
                  className="flex items-center gap-2 p-3 rounded-xl"
                  style={{
                    background: "rgba(0,255,0,0.06)",
                    border: "1px solid rgba(0,255,0,0.15)",
                  }}
                >
                  <Palette size={16} style={{ color: "var(--brand-green)" }} />
                  <div>
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Cor</p>
                    <p className="text-sm font-semibold text-white">{product.color}</p>
                  </div>
                </div>
              )}
              {product.model && (
                <div
                  className="flex items-center gap-2 p-3 rounded-xl"
                  style={{
                    background: "rgba(0,255,0,0.06)",
                    border: "1px solid rgba(0,255,0,0.15)",
                  }}
                >
                  <Package size={16} style={{ color: "var(--brand-green)" }} />
                  <div>
                    <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>Modelo</p>
                    <p className="text-sm font-semibold text-white">{product.model}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 mb-6">
              <button
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-base btn-yellow"
                onClick={handleAddToCart}
                disabled={addToCart.isPending}
              >
                <ShoppingCart size={20} />
                {addToCart.isPending ? "Adicionando..." : "Adicionar ao Carrinho"}
              </button>
            </div>

            {/* Stock */}
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
              {product.stock > 0 ? (
                <span style={{ color: "var(--brand-green)" }}>✓ Em estoque ({product.stock} unidades)</span>
              ) : (
                <span style={{ color: "#ff4444" }}>✗ Fora de estoque</span>
              )}
            </p>
          </div>
        </div>

        {/* Description */}
        {product.description && (
          <div
            className="rounded-2xl p-6 mb-8"
            style={{
              background: "linear-gradient(135deg, rgba(26,0,51,0.8) 0%, rgba(13,0,32,0.9) 100%)",
              border: "1px solid rgba(0,255,0,0.15)",
            }}
          >
            <h2
              className="text-xl font-bold mb-4"
              style={{ fontFamily: "Orbitron, sans-serif", color: "var(--brand-green)" }}
            >
              DESCRIÇÃO
            </h2>
            <p style={{ color: "rgba(255,255,255,0.75)", lineHeight: 1.8 }}>{product.description}</p>
          </div>
        )}

        {/* Installments */}
        {installmentsQuery.data && (
          <div
            className="rounded-2xl p-6 mb-8"
            style={{
              background: "linear-gradient(135deg, rgba(26,0,51,0.8) 0%, rgba(13,0,32,0.9) 100%)",
              border: "1px solid rgba(255,255,0,0.2)",
            }}
          >
            <h2
              className="text-xl font-bold mb-4"
              style={{ fontFamily: "Orbitron, sans-serif", color: "var(--brand-yellow)" }}
            >
              PARCELAMENTO
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {installmentsQuery.data.slice(0, 8).map((opt) => (
                <div
                  key={opt.installments}
                  className="p-3 rounded-xl text-center"
                  style={{
                    background: opt.installments === 1 ? "rgba(0,255,0,0.1)" : "rgba(255,255,255,0.04)",
                    border: `1px solid ${opt.installments === 1 ? "rgba(0,255,0,0.4)" : "rgba(255,255,255,0.1)"}`,
                  }}
                >
                  <p
                    className="text-lg font-black"
                    style={{ color: opt.installments === 1 ? "var(--brand-green)" : "white" }}
                  >
                    {opt.installments}x
                  </p>
                  <p className="text-xs font-semibold" style={{ color: "rgba(255,255,255,0.7)" }}>
                    R$ {opt.installmentValue.toFixed(2).replace(".", ",")}
                  </p>
                  {opt.hasInterest && (
                    <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.35)" }}>
                      c/ juros
                    </p>
                  )}
                  {!opt.hasInterest && (
                    <p className="text-xs mt-0.5" style={{ color: "var(--brand-green)", opacity: 0.7 }}>
                      sem juros
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews */}
        <div
          className="rounded-2xl p-6"
          style={{
            background: "linear-gradient(135deg, rgba(26,0,51,0.8) 0%, rgba(13,0,32,0.9) 100%)",
            border: "1px solid rgba(0,255,0,0.15)",
          }}
        >
          <h2
            className="text-xl font-bold mb-6"
            style={{ fontFamily: "Orbitron, sans-serif", color: "white" }}
          >
            AVALIAÇÕES ({reviewsQuery.data?.length ?? 0})
          </h2>

          {/* Add Review */}
          {isAuthenticated && (
            <div
              className="p-4 rounded-xl mb-6"
              style={{ background: "rgba(0,255,0,0.05)", border: "1px solid rgba(0,255,0,0.15)" }}
            >
              <p className="text-sm font-semibold mb-3" style={{ color: "var(--brand-green)" }}>
                Deixe sua avaliação
              </p>
              <div className="flex gap-1 mb-3">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => setRating(s)}>
                    <Star
                      size={24}
                      fill={s <= rating ? "var(--brand-yellow)" : "transparent"}
                      style={{ color: s <= rating ? "var(--brand-yellow)" : "rgba(255,255,255,0.3)" }}
                    />
                  </button>
                ))}
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Escreva seu comentário (opcional)..."
                rows={3}
                className="w-full p-3 rounded-xl text-sm resize-none outline-none mb-3"
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(0,255,0,0.2)",
                  color: "white",
                }}
              />
              <button
                className="btn-neon px-6 py-2 rounded-xl text-sm font-semibold"
                onClick={() =>
                  addReview.mutate({ productId: product.id, rating, comment: comment || undefined })
                }
                disabled={addReview.isPending}
              >
                {addReview.isPending ? "Enviando..." : "Enviar Avaliação"}
              </button>
            </div>
          )}

          {/* Reviews List */}
          {reviewsQuery.data?.length === 0 ? (
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.9rem" }}>
              Ainda não há avaliações. Seja o primeiro!
            </p>
          ) : (
            <div className="space-y-4">
              {reviewsQuery.data?.map((review) => (
                <div
                  key={review.id}
                  className="p-4 rounded-xl"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.08)",
                  }}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={14}
                          fill={s <= review.rating ? "var(--brand-yellow)" : "transparent"}
                          style={{
                            color:
                              s <= review.rating ? "var(--brand-yellow)" : "rgba(255,255,255,0.2)",
                          }}
                        />
                      ))}
                    </div>
                    <span className="text-xs" style={{ color: "rgba(255,255,255,0.35)" }}>
                      {new Date(review.createdAt).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                  {review.comment && (
                    <p className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
                      {review.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

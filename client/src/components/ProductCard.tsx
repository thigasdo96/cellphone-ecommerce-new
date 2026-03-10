import { Link } from "wouter";
import { ShoppingCart, Eye } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";

interface Product {
  id: number;
  name: string;
  slug: string;
  price: string;
  imageUrl: string | null;
  brand: string | null;
  storage: string | null;
  ram: string | null;
  discount: number | null;
}

export default function ProductCard({ product }: { product: Product }) {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();

  const addToCart = trpc.cart.add.useMutation({
    onSuccess: () => {
      utils.cart.get.invalidate();
      toast.success("Produto adicionado ao carrinho!", {
        style: {
          background: "rgba(13,0,32,0.98)",
          border: "1px solid rgba(0,255,0,0.4)",
          color: "#fff",
        },
      });
    },
    onError: () => toast.error("Erro ao adicionar ao carrinho"),
  });

  const price = parseFloat(product.price);
  const discountedPrice =
    product.discount && product.discount > 0
      ? price * (1 - product.discount / 100)
      : price;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast("Faça login para adicionar ao carrinho", {
        action: {
          label: "Entrar",
          onClick: () => (window.location.href = getLoginUrl()),
        },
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
    <Link href={`/produto/${product.slug}`}>
      <div
        className="card-product rounded-xl overflow-hidden cursor-pointer group"
        style={{ height: "100%" }}
      >
        {/* Image */}
        <div
          className="relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, rgba(45,0,82,0.3) 0%, rgba(13,0,32,0.5) 100%)",
            height: 200,
          }}
        >
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span style={{ fontSize: "4rem" }}>📱</span>
            </div>
          )}

          {/* Discount Badge */}
          {product.discount && product.discount > 0 && (
            <div className="absolute top-3 left-3">
              <span className="badge-discount">{product.discount}% OFF</span>
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-4">
          {product.brand && (
            <p
              className="text-xs font-semibold uppercase tracking-widest mb-1"
              style={{ color: "var(--brand-green)", opacity: 0.8 }}
            >
              {product.brand}
            </p>
          )}
          <h3
            className="font-semibold text-sm leading-tight mb-2 line-clamp-2"
            style={{ color: "rgba(255,255,255,0.9)" }}
          >
            {product.name}
          </h3>

          {/* Specs */}
          {(product.storage || product.ram) && (
            <div className="flex gap-2 mb-3">
              {product.storage && (
                <span
                  className="text-xs px-2 py-0.5 rounded"
                  style={{
                    background: "rgba(0,255,0,0.08)",
                    border: "1px solid rgba(0,255,0,0.2)",
                    color: "rgba(255,255,255,0.7)",
                  }}
                >
                  {product.storage}
                </span>
              )}
              {product.ram && (
                <span
                  className="text-xs px-2 py-0.5 rounded"
                  style={{
                    background: "rgba(0,255,0,0.08)",
                    border: "1px solid rgba(0,255,0,0.2)",
                    color: "rgba(255,255,255,0.7)",
                  }}
                >
                  {product.ram}
                </span>
              )}
            </div>
          )}

          {/* Price */}
          <div className="mb-4">
            {product.discount && product.discount > 0 && (
              <p
                className="text-xs line-through"
                style={{ color: "rgba(255,255,255,0.4)" }}
              >
                R$ {price.toFixed(2).replace(".", ",")}
              </p>
            )}
            <p
              className="text-xl font-bold"
              style={{
                color: "var(--brand-green)",
                textShadow: "0 0 8px rgba(0,255,0,0.4)",
              }}
            >
              R$ {discountedPrice.toFixed(2).replace(".", ",")}
            </p>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.4)" }}>
              ou 12x de R$ {(discountedPrice / 12).toFixed(2).replace(".", ",")}
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold btn-neon"
              onClick={handleAddToCart}
              disabled={addToCart.isPending}
            >
              <ShoppingCart size={14} />
              {addToCart.isPending ? "..." : "Carrinho"}
            </button>
            <Link href={`/produto/${product.slug}`}>
              <button
                className="flex items-center justify-center px-3 py-2 rounded-lg text-xs transition-all"
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  color: "rgba(255,255,255,0.7)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <Eye size={14} />
              </button>
            </Link>
          </div>
        </div>
      </div>
    </Link>
  );
}

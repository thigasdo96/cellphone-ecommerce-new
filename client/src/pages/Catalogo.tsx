import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Search } from "lucide-react";
import ProductCard from "@/components/ProductCard";

type Ordenacao = "recentes" | "menor" | "maior";

export default function Catalogo() {
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | undefined>(undefined);
  const [buscaDigitada, setBuscaDigitada] = useState("");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [ordenacao, setOrdenacao] = useState<Ordenacao>("recentes");

  useEffect(() => {
    const id = window.setTimeout(() => setBusca(buscaDigitada.trim()), 400);
    return () => window.clearTimeout(id);
  }, [buscaDigitada]);

  useEffect(() => {
    setPagina(1);
  }, [categoriaSelecionada, busca, ordenacao]);

  const categoriesQuery = trpc.products.categories.useQuery();
  const productsQuery = trpc.products.list.useQuery({
    category: categoriaSelecionada,
    pagina,
    tamanhoPagina: 12,
    ordenarPreco: ordenacao,
    busca: busca || undefined,
  });

  const lista = productsQuery.data?.produtos ?? [];
  const total = productsQuery.data?.total ?? 0;
  const totalPaginas = productsQuery.data?.totalPaginas ?? 0;

  return (
    <div className="min-h-screen py-8">
      <div className="container">
        <div className="mb-8">
          <h1
            className="text-3xl md:text-4xl font-black mb-2"
            style={{ fontFamily: "Orbitron, sans-serif", color: "white" }}
          >
            CATÁLOGO
          </h1>
          <div
            className="h-0.5 w-20 rounded mb-4"
            style={{ background: "var(--brand-green)", boxShadow: "0 0 8px rgba(0,255,0,0.5)" }}
          />
          <p style={{ color: "rgba(255,255,255,0.55)", fontSize: "0.9rem" }}>
            {total} produto{total !== 1 ? "s" : ""} encontrado{total !== 1 ? "s" : ""}
            {totalPaginas > 1 ? ` · página ${pagina} de ${totalPaginas}` : ""}
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "rgba(255,255,255,0.4)" }}
            />
            <input
              type="text"
              placeholder="Buscar produto..."
              value={buscaDigitada}
              onChange={(e) => setBuscaDigitada(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(0,255,0,0.2)",
                color: "white",
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs w-full sm:w-auto" style={{ color: "rgba(255,255,255,0.45)" }}>
              Ordenar:
            </span>
            {(
              [
                { v: "recentes" as const, label: "Recentes" },
                { v: "menor" as const, label: "Menor preço" },
                { v: "maior" as const, label: "Maior preço" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => setOrdenacao(opt.v)}
                className="px-3 py-2 rounded-xl text-xs font-semibold transition-all"
                style={
                  ordenacao === opt.v
                    ? {
                        background: "var(--brand-green)",
                        color: "#000",
                        boxShadow: "0 0 10px rgba(0,255,0,0.35)",
                      }
                    : {
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(0,255,0,0.15)",
                        color: "rgba(255,255,255,0.75)",
                      }
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          <button
            type="button"
            onClick={() => setCategoriaSelecionada(undefined)}
            className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
            style={
              !categoriaSelecionada
                ? {
                    background: "var(--brand-green)",
                    color: "#000",
                    boxShadow: "0 0 12px rgba(0,255,0,0.4)",
                  }
                : {
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(0,255,0,0.2)",
                    color: "rgba(255,255,255,0.7)",
                  }
            }
          >
            Todos
          </button>
          {categoriesQuery.data?.map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => setCategoriaSelecionada(cat.slug)}
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
              style={
                categoriaSelecionada === cat.slug
                  ? {
                      background: "var(--brand-green)",
                      color: "#000",
                      boxShadow: "0 0 12px rgba(0,255,0,0.4)",
                    }
                  : {
                      background: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(0,255,0,0.2)",
                      color: "rgba(255,255,255,0.7)",
                    }
              }
            >
              {cat.name}
            </button>
          ))}
        </div>

        {productsQuery.isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className="rounded-xl animate-pulse"
                style={{ height: 340, background: "rgba(255,255,255,0.05)" }}
              />
            ))}
          </div>
        ) : lista.length === 0 ? (
          <div className="text-center py-20">
            <span style={{ fontSize: "4rem" }}>📱</span>
            <p className="mt-4 text-lg font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>
              Nenhum produto encontrado
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {lista.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            {totalPaginas > 1 && (
              <div className="flex justify-center items-center gap-3 mt-10">
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl text-sm font-semibold btn-neon disabled:opacity-40"
                  disabled={pagina <= 1}
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                >
                  Anterior
                </button>
                <span className="text-sm" style={{ color: "rgba(255,255,255,0.6)" }}>
                  {pagina} / {totalPaginas}
                </span>
                <button
                  type="button"
                  className="px-4 py-2 rounded-xl text-sm font-semibold btn-neon disabled:opacity-40"
                  disabled={pagina >= totalPaginas}
                  onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                >
                  Próxima
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

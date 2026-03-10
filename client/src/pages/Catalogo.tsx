import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Search } from "lucide-react";
import ProductCard from "@/components/ProductCard";

export default function Catalogo() {
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState("");

  const categoriesQuery = trpc.products.categories.useQuery();
  const productsQuery = trpc.products.list.useQuery({ category: selectedCategory });

  const filtered = (productsQuery.data ?? []).filter((p) =>
    search.trim() === "" ? true : p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen py-8">
      <div className="container">
        {/* Header */}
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
            {filtered.length} produto{filtered.length !== 1 ? "s" : ""} encontrado{filtered.length !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "rgba(255,255,255,0.4)" }}
            />
            <input
              type="text"
              placeholder="Buscar produto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(0,255,0,0.2)",
                color: "white",
              }}
            />
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory(undefined)}
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
              style={
                !selectedCategory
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
                key={cat.id}
                onClick={() => setSelectedCategory(cat.slug)}
                className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                style={
                  selectedCategory === cat.slug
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
        </div>

        {/* Products Grid */}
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
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <span style={{ fontSize: "4rem" }}>📱</span>
            <p className="mt-4 text-lg font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>
              Nenhum produto encontrado
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

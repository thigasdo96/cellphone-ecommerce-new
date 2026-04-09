import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useEffect } from "react";
import { MapPin, Zap, Shield, Truck, Wrench } from "lucide-react";
import ProductCard from "@/components/ProductCard";

export default function Home() {
  const [, navigate] = useLocation();
  const seedMutation = trpc.products.seed.useMutation();
  const productsQuery = trpc.products.list.useQuery({});

  useEffect(() => {
    seedMutation.mutate();
  }, []);

  const featured = productsQuery.data?.produtos.slice(0, 4) ?? [];

  return (
    <div className="min-h-screen">
      {/* ─── Hero Section ─────────────────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden py-20 md:py-32"
        style={{
          background: "linear-gradient(135deg, rgba(13,0,32,1) 0%, rgba(26,0,51,0.9) 50%, rgba(45,0,82,0.7) 100%)",
        }}
      >
        {/* Decorative grid */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "linear-gradient(rgba(0,255,0,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,0,0.3) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />

        <div className="container relative z-10">
          <div className="max-w-2xl">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-6"
              style={{
                background: "rgba(0,255,0,0.1)",
                border: "1px solid rgba(0,255,0,0.3)",
                color: "var(--brand-green)",
              }}
            >
              <Zap size={12} />
              Novidades chegando toda semana
            </div>

            <h1
              className="text-4xl md:text-6xl font-black mb-6 leading-tight"
              style={{ fontFamily: "Orbitron, sans-serif" }}
            >
              <span style={{ color: "white" }}>OS MELHORES</span>
              <br />
              <span className="text-neon">CELULARES</span>
              <br />
              <span style={{ color: "white" }}>DO MERCADO</span>
            </h1>

            <p className="text-lg mb-8" style={{ color: "rgba(255,255,255,0.65)", lineHeight: 1.7 }}>
              <strong style={{ color: "white" }}>Apple e Xiaomi</strong> — os top lançamentos com os melhores preços,
              parcelamento em até <span style={{ color: "var(--brand-yellow)", fontWeight: 700 }}>12x</span> e
              <span style={{ color: "var(--brand-green)", fontWeight: 700 }}> conserto especializado</span> de celulares.
            </p>

            <div className="flex flex-wrap gap-4">
              <button
                className="px-8 py-3 rounded-xl font-bold text-base btn-yellow"
                style={{ fontFamily: "Orbitron, sans-serif", letterSpacing: "0.05em" }}
                onClick={() => navigate("/catalogo")}
              >
                VER CATÁLOGO
              </button>
              <button
                className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm btn-neon"
                onClick={() => navigate("/mapa")}
              >
                <MapPin size={16} />
                Nossa Loja
              </button>
            </div>
          </div>

          {/* Floating phone mockup */}
          <div
            className="absolute right-8 top-1/2 -translate-y-1/2 hidden lg:block"
            style={{ opacity: 0.85 }}
          >
            <div
              className="text-center"
              style={{
                fontSize: "12rem",
                lineHeight: 1,
                filter: "drop-shadow(0 0 40px rgba(0,255,0,0.3))",
              }}
            >
              📱
            </div>
          </div>
        </div>

        {/* Bottom gradient fade */}
        <div
          className="absolute bottom-0 left-0 right-0 h-24"
          style={{
            background: "linear-gradient(transparent, rgba(13,0,32,1))",
          }}
        />
      </section>

      {/* ─── Promo Banner ─────────────────────────────────────────────────────── */}
      <section className="py-6">
        <div className="container">
          <div
            className="rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4"
            style={{
              background: "linear-gradient(135deg, rgba(45,0,82,0.8) 0%, rgba(26,0,51,0.9) 100%)",
              border: "1px solid rgba(255,255,0,0.3)",
              boxShadow: "0 0 30px rgba(255,255,0,0.05)",
            }}
          >
            <div className="flex items-center gap-4">
              <div
                className="text-5xl font-black"
                style={{
                  fontFamily: "Orbitron, sans-serif",
                  color: "var(--brand-yellow)",
                  textShadow: "0 0 20px rgba(255,255,0,0.5)",
                }}
              >
                10% OFF
              </div>
              <div>
                <p className="font-bold text-white text-lg">Primeira Compra</p>
                <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.85rem" }}>
                  Use o código <strong style={{ color: "var(--brand-yellow)" }}>ALECELL10</strong> no checkout
                </p>
              </div>
            </div>
            <button
              className="btn-yellow px-6 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap"
              onClick={() => navigate("/catalogo")}
            >
              APROVEITAR AGORA
            </button>
          </div>
        </div>
      </section>

      {/* ─── Featured Products ────────────────────────────────────────────────── */}
      <section className="py-12">
        <div className="container">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2
                className="text-2xl md:text-3xl font-bold text-white"
                style={{ fontFamily: "Orbitron, sans-serif" }}
              >
                DESTAQUES
              </h2>
              <div
                className="h-0.5 mt-2 w-16 rounded"
                style={{ background: "var(--brand-green)", boxShadow: "0 0 8px rgba(0,255,0,0.5)" }}
              />
            </div>
            <button
              className="btn-neon px-4 py-2 rounded-lg text-sm"
              onClick={() => navigate("/catalogo")}
            >
              Ver todos →
            </button>
          </div>

          {productsQuery.isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="rounded-xl animate-pulse"
                  style={{ height: 320, background: "rgba(255,255,255,0.05)" }}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ─── Features / Why Us ───────────────────────────────────────────────── */}
      <section className="py-12">
        <div className="container">
          <h2
            className="text-2xl font-bold text-center mb-10"
            style={{ fontFamily: "Orbitron, sans-serif", color: "white" }}
          >
            POR QUE ESCOLHER A{" "}
            <span className="text-neon">ALECELL?</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <Shield size={28} />,
                title: "Garantia Oficial",
                desc: "Todos os produtos com garantia de fábrica e suporte técnico especializado.",
              },
              {
                icon: <Zap size={28} />,
                title: "Parcelamento Fácil",
                desc: "Parcele em até 12x com as menores taxas do mercado. Sem burocracia.",
              },
              {
                icon: <Truck size={28} />,
                title: "Entrega Rápida",
                desc: "Enviamos para todo o Brasil com rastreamento em tempo real.",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="p-6 rounded-xl text-center"
                style={{
                  background: "linear-gradient(135deg, rgba(26,0,51,0.8) 0%, rgba(13,0,32,0.9) 100%)",
                  border: "1px solid rgba(0,255,0,0.15)",
                }}
              >
                <div
                  className="inline-flex items-center justify-center w-14 h-14 rounded-xl mb-4"
                  style={{
                    background: "rgba(0,255,0,0.1)",
                    border: "1px solid rgba(0,255,0,0.3)",
                    color: "var(--brand-green)",
                  }}
                >
                  {item.icon}
                </div>
                <h3 className="font-bold text-white mb-2">{item.title}</h3>
                <p className="text-sm" style={{ color: "rgba(255,255,255,0.55)" }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── About Section ───────────────────────────────────────────────────── */}
      <section className="py-12">
        <div className="container">
          <div
            className="rounded-2xl p-8 md:p-12"
            style={{
              background: "linear-gradient(135deg, rgba(26,0,51,0.9) 0%, rgba(45,0,82,0.7) 100%)",
              border: "1px solid rgba(0,255,0,0.2)",
            }}
          >
            <div className="max-w-2xl">
              <h2
                className="text-2xl md:text-3xl font-bold mb-4"
                style={{ fontFamily: "Orbitron, sans-serif" }}
              >
                <span className="text-neon">O QUE É A ALECELL?</span>
              </h2>
              <p className="mb-4" style={{ color: "rgba(255,255,255,0.75)", lineHeight: 1.8 }}>
                A ALECELL é uma loja especializada em smartphones de alta qualidade. Trabalhamos com
                as principais marcas do mercado — Apple, Samsung, Xiaomi e Motorola — oferecendo
                produtos originais com garantia e os melhores preços.
              </p>
              <p style={{ color: "rgba(255,255,255,0.55)", lineHeight: 1.8, fontSize: "0.9rem" }}>
                Nossa missão é conectar você à tecnologia de ponta com atendimento personalizado,
                parcelamento facilitado e entrega rápida para todo o Brasil. Venha nos visitar!
              </p>
              <div className="flex gap-4 mt-6">
                <button
                  className="btn-neon px-6 py-2.5 rounded-xl font-semibold text-sm"
                  onClick={() => navigate("/catalogo")}
                >
                  Ver Produtos
                </button>
                <button
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold text-sm transition-all"
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.15)",
                    color: "rgba(255,255,255,0.7)",
                  }}
                  onClick={() => navigate("/mapa")}
                >
                  <MapPin size={16} />
                  Como Chegar
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Conserto Banner ─────────────────────────────────────────────────────────────────── */}
      <section className="py-10">
        <div className="container">
          <div
            className="rounded-2xl p-7 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6"
            style={{
              background: "linear-gradient(135deg, rgba(13,0,32,0.95) 0%, rgba(26,0,51,0.9) 100%)",
              border: "1px solid rgba(0,255,0,0.3)",
              boxShadow: "0 0 30px rgba(0,255,0,0.05)",
            }}
          >
            <div className="flex items-center gap-5">
              <div
                className="flex items-center justify-center w-16 h-16 rounded-2xl shrink-0"
                style={{ background: "rgba(0,255,0,0.1)", border: "1px solid rgba(0,255,0,0.3)", color: "var(--brand-green)" }}
              >
                <Wrench size={32} />
              </div>
              <div>
                <h3
                  className="text-xl font-black text-white mb-1"
                  style={{ fontFamily: "Orbitron, sans-serif" }}
                >
                  CONSERTO DE CELULARES
                </h3>
                <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.9rem", lineHeight: 1.6 }}>
                  Tela quebrada, bateria fraca, não carrega? Consertamos <strong style={{ color: "white" }}>iPhone e Xiaomi</strong> com
                  garantia de 90 dias e peças de qualidade.
                </p>
              </div>
            </div>
            <button
              className="btn-neon px-7 py-3 rounded-xl font-bold whitespace-nowrap shrink-0"
              onClick={() => navigate("/conserto")}
            >
              Ver Serviços
            </button>
          </div>
        </div>
      </section>

      {/* ─── Footer ─────────────────────────────────────────────────────────────────────── */}     <footer
        className="py-8 mt-8"
        style={{
          borderTop: "1px solid rgba(0,255,0,0.15)",
          background: "rgba(13,0,32,0.8)",
        }}
      >
        <div className="container text-center">
          <span
            style={{
              fontFamily: "Orbitron, sans-serif",
              color: "var(--brand-green)",
              fontWeight: 700,
              fontSize: "1.1rem",
              textShadow: "0 0 8px rgba(0,255,0,0.4)",
            }}
          >
            ALECELL
          </span>
          <p className="text-xs mt-2" style={{ color: "rgba(255,255,255,0.3)" }}>
            © 2025 ALECELL. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}

import { useState } from "react";
import { useLocation } from "wouter";
import { Wrench, Smartphone, Battery, Wifi, Camera, Monitor, Shield, Clock, CheckCircle, Phone, MapPin } from "lucide-react";
import { toast } from "sonner";

const services = [
  {
    icon: <Monitor size={28} />,
    title: "Troca de Tela",
    desc: "Substituição de display original para iPhone e Xiaomi. Tela quebrada ou sem imagem.",
    price: "A partir de R$ 199",
    time: "1–2 horas",
  },
  {
    icon: <Battery size={28} />,
    title: "Troca de Bateria",
    desc: "Bateria original com garantia. Resolve problemas de descarregamento rápido e desligamento.",
    price: "A partir de R$ 129",
    time: "30–60 min",
  },
  {
    icon: <Smartphone size={28} />,
    title: "Conector de Carga",
    desc: "Troca do conector USB-C ou Lightning. Celular não carrega ou carrega intermitente.",
    price: "A partir de R$ 99",
    time: "1 hora",
  },
  {
    icon: <Camera size={28} />,
    title: "Câmera",
    desc: "Substituição de câmera frontal ou traseira. Fotos embaçadas, câmera preta ou travando.",
    price: "A partir de R$ 149",
    time: "1–2 horas",
  },
  {
    icon: <Wifi size={28} />,
    title: "Placa / Software",
    desc: "Diagnóstico e reparo de placa-mãe, problemas de Wi-Fi, Bluetooth, sinal e travamentos.",
    price: "Consultar",
    time: "1–3 dias",
  },
  {
    icon: <Wrench size={28} />,
    title: "Outros Reparos",
    desc: "Alto-falante, microfone, botões, carcaça, danos por água e qualquer outro problema.",
    price: "Consultar",
    time: "Variável",
  },
];

const brands = ["iPhone (todos os modelos)", "Xiaomi / Redmi / POCO"];

const faqs = [
  {
    q: "Quanto tempo demora o conserto?",
    a: "A maioria dos reparos simples (tela, bateria, conector) é feita no mesmo dia, em 1 a 2 horas. Reparos de placa ou danos por água podem levar de 1 a 3 dias úteis.",
  },
  {
    q: "Os peças usadas são originais?",
    a: "Trabalhamos com peças originais e de alta qualidade. Informamos sempre o tipo de peça antes do reparo para você decidir.",
  },
  {
    q: "Tem garantia no conserto?",
    a: "Sim! Todos os nossos reparos têm garantia de 90 dias nas peças e na mão de obra.",
  },
  {
    q: "Preciso agendar ou posso ir direto?",
    a: "Você pode ir direto à nossa loja, mas recomendamos agendar pelo WhatsApp para garantir atendimento imediato e sem espera.",
  },
];

export default function Conserto() {
  const [, navigate] = useLocation();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const handleWhatsApp = (service?: string) => {
    const msg = service
      ? `Olá! Gostaria de agendar um conserto: *${service}*. Pode me passar mais informações?`
      : "Olá! Gostaria de agendar um conserto de celular. Pode me ajudar?";
    const encoded = encodeURIComponent(msg);
    window.open(`https://wa.me/5500000000000?text=${encoded}`, "_blank");
    toast.success("Abrindo WhatsApp...", {
      style: { background: "rgba(13,0,32,0.98)", border: "1px solid rgba(0,255,0,0.4)", color: "#fff" },
    });
  };

  return (
    <div className="min-h-screen py-8">
      <div className="container">

        {/* ─── Hero ──────────────────────────────────────────────────────── */}
        <div
          className="rounded-2xl p-8 md:p-12 mb-10 relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, rgba(26,0,51,0.95) 0%, rgba(45,0,82,0.8) 100%)",
            border: "1px solid rgba(0,255,0,0.25)",
          }}
        >
          {/* Grid decoration */}
          <div
            className="absolute inset-0 opacity-5"
            style={{
              backgroundImage:
                "linear-gradient(rgba(0,255,0,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,0,0.5) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
          />
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4"
                style={{ background: "rgba(0,255,0,0.1)", border: "1px solid rgba(0,255,0,0.3)", color: "var(--brand-green)" }}
              >
                <Wrench size={12} />
                Assistência Técnica Especializada
              </div>
              <h1
                className="text-3xl md:text-5xl font-black mb-3"
                style={{ fontFamily: "Orbitron, sans-serif", color: "white" }}
              >
                CONSERTO DE{" "}
                <span className="text-neon">CELULARES</span>
              </h1>
              <p style={{ color: "rgba(255,255,255,0.65)", lineHeight: 1.7, maxWidth: 520 }}>
                Reparamos <strong style={{ color: "white" }}>iPhone e Xiaomi</strong> com peças de qualidade,
                garantia de 90 dias e atendimento rápido. Traga seu celular ou agende pelo WhatsApp.
              </p>
            </div>
            <div className="flex flex-col gap-3 shrink-0">
              <button
                className="btn-neon px-7 py-3 rounded-xl font-bold flex items-center gap-2 whitespace-nowrap"
                onClick={() => handleWhatsApp()}
              >
                <Phone size={18} />
                Agendar pelo WhatsApp
              </button>
              <button
                className="px-7 py-3 rounded-xl font-semibold text-sm flex items-center gap-2 whitespace-nowrap transition-all"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.7)" }}
                onClick={() => navigate("/mapa")}
              >
                <MapPin size={16} />
                Ver Localização
              </button>
            </div>
          </div>
        </div>

        {/* ─── Brands ────────────────────────────────────────────────────── */}
        <div className="flex flex-wrap gap-4 mb-10">
          {brands.map((b) => (
            <div
              key={b}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
              style={{
                background: "rgba(0,255,0,0.08)",
                border: "1px solid rgba(0,255,0,0.25)",
                color: "var(--brand-green)",
              }}
            >
              <CheckCircle size={14} />
              {b}
            </div>
          ))}
        </div>

        {/* ─── Services Grid ─────────────────────────────────────────────── */}
        <h2
          className="text-2xl font-bold mb-6"
          style={{ fontFamily: "Orbitron, sans-serif", color: "white" }}
        >
          SERVIÇOS
          <div className="h-0.5 w-16 mt-2 rounded" style={{ background: "var(--brand-green)", boxShadow: "0 0 8px rgba(0,255,0,0.5)" }} />
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-12">
          {services.map((s, i) => (
            <div
              key={i}
              className="p-6 rounded-2xl flex flex-col gap-4 group transition-all cursor-pointer"
              style={{
                background: "linear-gradient(135deg, rgba(26,0,51,0.85) 0%, rgba(13,0,32,0.9) 100%)",
                border: "1px solid rgba(0,255,0,0.12)",
              }}
              onClick={() => handleWhatsApp(s.title)}
            >
              <div className="flex items-start justify-between">
                <div
                  className="flex items-center justify-center w-12 h-12 rounded-xl"
                  style={{ background: "rgba(0,255,0,0.1)", border: "1px solid rgba(0,255,0,0.25)", color: "var(--brand-green)" }}
                >
                  {s.icon}
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold" style={{ color: "var(--brand-yellow)" }}>{s.price}</p>
                  <p className="text-xs mt-0.5 flex items-center gap-1 justify-end" style={{ color: "rgba(255,255,255,0.4)" }}>
                    <Clock size={10} />
                    {s.time}
                  </p>
                </div>
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">{s.title}</h3>
                <p className="text-sm" style={{ color: "rgba(255,255,255,0.55)", lineHeight: 1.6 }}>{s.desc}</p>
              </div>
              <button
                className="mt-auto text-xs font-semibold py-2 rounded-lg transition-all"
                style={{ color: "var(--brand-green)", background: "rgba(0,255,0,0.06)", border: "1px solid rgba(0,255,0,0.15)" }}
              >
                Solicitar este serviço →
              </button>
            </div>
          ))}
        </div>

        {/* ─── Guarantees ────────────────────────────────────────────────── */}
        <div
          className="rounded-2xl p-6 md:p-8 mb-12 grid grid-cols-2 md:grid-cols-4 gap-6"
          style={{
            background: "linear-gradient(135deg, rgba(26,0,51,0.7) 0%, rgba(13,0,32,0.8) 100%)",
            border: "1px solid rgba(255,255,0,0.15)",
          }}
        >
          {[
            { icon: <Shield size={24} />, title: "90 dias de garantia", sub: "Peças e mão de obra" },
            { icon: <CheckCircle size={24} />, title: "Peças de qualidade", sub: "Originais e compatíveis" },
            { icon: <Clock size={24} />, title: "Atendimento rápido", sub: "Maioria no mesmo dia" },
            { icon: <Wrench size={24} />, title: "Técnicos especializados", sub: "iPhone e Xiaomi" },
          ].map((item, i) => (
            <div key={i} className="text-center">
              <div
                className="inline-flex items-center justify-center w-12 h-12 rounded-xl mb-3"
                style={{ background: "rgba(255,255,0,0.08)", border: "1px solid rgba(255,255,0,0.2)", color: "var(--brand-yellow)" }}
              >
                {item.icon}
              </div>
              <p className="font-bold text-white text-sm">{item.title}</p>
              <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.45)" }}>{item.sub}</p>
            </div>
          ))}
        </div>

        {/* ─── FAQ ───────────────────────────────────────────────────────── */}
        <h2
          className="text-2xl font-bold mb-6"
          style={{ fontFamily: "Orbitron, sans-serif", color: "white" }}
        >
          DÚVIDAS FREQUENTES
          <div className="h-0.5 w-16 mt-2 rounded" style={{ background: "var(--brand-green)", boxShadow: "0 0 8px rgba(0,255,0,0.5)" }} />
        </h2>

        <div className="space-y-3 mb-12">
          {faqs.map((faq, i) => (
            <div
              key={i}
              className="rounded-xl overflow-hidden cursor-pointer"
              style={{ border: "1px solid rgba(0,255,0,0.15)", background: "rgba(26,0,51,0.7)" }}
              onClick={() => setOpenFaq(openFaq === i ? null : i)}
            >
              <div className="flex items-center justify-between px-5 py-4">
                <p className="font-semibold text-sm text-white">{faq.q}</p>
                <span style={{ color: "var(--brand-green)", fontSize: "1.2rem", lineHeight: 1 }}>
                  {openFaq === i ? "−" : "+"}
                </span>
              </div>
              {openFaq === i && (
                <div
                  className="px-5 pb-4 text-sm"
                  style={{ color: "rgba(255,255,255,0.6)", lineHeight: 1.7, borderTop: "1px solid rgba(0,255,0,0.1)" }}
                >
                  <p className="pt-3">{faq.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* ─── CTA Final ─────────────────────────────────────────────────── */}
        <div
          className="rounded-2xl p-8 text-center"
          style={{
            background: "linear-gradient(135deg, rgba(0,255,0,0.08) 0%, rgba(26,0,51,0.9) 100%)",
            border: "1px solid rgba(0,255,0,0.3)",
          }}
        >
          <Wrench size={40} className="mx-auto mb-4" style={{ color: "var(--brand-green)" }} />
          <h3
            className="text-2xl font-black mb-2"
            style={{ fontFamily: "Orbitron, sans-serif", color: "white" }}
          >
            PRONTO PARA CONSERTAR?
          </h3>
          <p className="mb-6" style={{ color: "rgba(255,255,255,0.6)", lineHeight: 1.7 }}>
            Traga seu celular até a nossa loja ou agende pelo WhatsApp. Orçamento gratuito e sem compromisso!
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              className="btn-neon px-8 py-3 rounded-xl font-bold flex items-center gap-2 justify-center"
              onClick={() => handleWhatsApp()}
            >
              <Phone size={18} />
              Falar no WhatsApp
            </button>
            <button
              className="px-8 py-3 rounded-xl font-semibold text-sm flex items-center gap-2 justify-center transition-all"
              style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.7)" }}
              onClick={() => navigate("/mapa")}
            >
              <MapPin size={16} />
              Como Chegar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

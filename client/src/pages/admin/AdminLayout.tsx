import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Home,
  Shield,
} from "lucide-react";

type Props = {
  titulo: string;
  children: React.ReactNode;
};

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/produtos", label: "Produtos", icon: Package },
  { href: "/admin/pedidos", label: "Pedidos", icon: ShoppingBag },
  { href: "/admin/usuarios", label: "Usuários", icon: Users },
];

export default function AdminLayout({ titulo, children }: Props) {
  const [location] = useLocation();
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-white">
        Carregando...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-8">
        <Shield className="w-16 h-16" style={{ color: "rgba(0,255,0,0.4)" }} />
        <p className="text-white font-semibold">Faça login para acessar o painel.</p>
        <a href={getLoginUrl()} className="btn-neon px-6 py-3 rounded-xl font-semibold">
          Entrar
        </a>
      </div>
    );
  }

  if (user?.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-8">
        <p className="text-white text-center max-w-md">
          Você não tem permissão de administrador. Entre com uma conta autorizada ou peça
          promoção a um admin.
        </p>
        <Link href="/">
          <span className="btn-neon px-6 py-3 rounded-xl font-semibold inline-block cursor-pointer">
            Voltar à loja
          </span>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ background: "#0a0018" }}>
      <aside
        className="w-full md:w-56 flex-shrink-0 p-4 md:min-h-screen"
        style={{
          background: "linear-gradient(180deg, rgba(13,0,32,0.98) 0%, rgba(26,0,51,0.95) 100%)",
          borderBottom: "1px solid rgba(0,255,0,0.15)",
          borderRight: "1px solid rgba(0,255,0,0.1)",
        }}
      >
        <div className="flex items-center gap-2 mb-6 px-2">
          <Shield size={22} style={{ color: "var(--brand-green)" }} />
          <span
            className="font-bold text-sm"
            style={{ fontFamily: "Orbitron, sans-serif", color: "var(--brand-green)" }}
          >
            ADMIN
          </span>
        </div>
        <nav className="flex flex-row md:flex-col gap-1 flex-wrap md:flex-nowrap">
          {links.map(({ href, label, icon: Icon }) => {
            const ativo = href === "/admin" ? location === "/admin" : location.startsWith(href);
            return (
              <Link key={href} href={href}>
                <span
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm cursor-pointer transition-all w-full md:w-auto"
                  style={{
                    background: ativo ? "rgba(0,255,0,0.12)" : "transparent",
                    color: ativo ? "var(--brand-green)" : "rgba(255,255,255,0.75)",
                    border: ativo ? "1px solid rgba(0,255,0,0.35)" : "1px solid transparent",
                  }}
                >
                  <Icon size={18} />
                  {label}
                </span>
              </Link>
            );
          })}
        </nav>
        <div
          className="mt-6 pt-4 px-2 border-t"
          style={{ borderColor: "rgba(0,255,0,0.12)" }}
        >
          <p className="text-xs truncate mb-3" style={{ color: "rgba(255,255,255,0.45)" }}>
            {user.name ?? user.email ?? "Admin"}
          </p>
          <Link href="/">
            <span className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: "rgba(255,255,255,0.55)" }}>
              <Home size={14} />
              Voltar à loja
            </span>
          </Link>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-8 overflow-x-auto">
        <h1
          className="text-2xl md:text-3xl font-black mb-6 text-white"
          style={{ fontFamily: "Orbitron, sans-serif" }}
        >
          {titulo}
        </h1>
        {children}
      </main>
    </div>
  );
}

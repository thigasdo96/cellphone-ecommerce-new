import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { ShoppingCart, User, Menu, X, LogOut, Package, Shield } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const loginRef = useRef<HTMLDivElement>(null);
  const [location, navigate] = useLocation();
  const { user, isAuthenticated, logout } = useAuth();

  const cartQuery = trpc.cart.get.useQuery(undefined, { enabled: isAuthenticated });
  const cartCount = cartQuery.data?.items?.reduce((acc, i) => acc + i.quantity, 0) ?? 0;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (loginRef.current && !loginRef.current.contains(e.target as Node)) {
        setLoginOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/catalogo", label: "Catálogo" },
    { href: "/conserto", label: "Conserto" },
    { href: "/mapa", label: "Nossa Loja" },
  ];

  const isActive = (href: string) =>
    href === "/" ? location === "/" : location.startsWith(href);

  return (
    <nav
      style={{
        background: "linear-gradient(180deg, rgba(13,0,32,0.98) 0%, rgba(26,0,51,0.95) 100%)",
        borderBottom: "1px solid rgba(0,255,0,0.2)",
        boxShadow: "0 2px 20px rgba(0,0,0,0.5)",
      }}
      className="sticky top-0 z-50"
    >
      <div className="container">
        <div className="flex items-center justify-between h-16">
          {/* Logo — plain <a> via Link, no nested button */}
          <Link href="/">
            <div className="flex items-center gap-2 group cursor-pointer">
              <div
                style={{
                  background: "var(--brand-green)",
                  borderRadius: "6px",
                  width: 36,
                  height: 36,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 0 12px rgba(0,255,0,0.5)",
                }}
              >
                <span style={{ color: "#000", fontWeight: 900, fontSize: "0.9rem", fontFamily: "Orbitron, sans-serif" }}>
                  AC
                </span>
              </div>
              <span
                style={{
                  fontFamily: "Orbitron, sans-serif",
                  fontWeight: 700,
                  fontSize: "1.1rem",
                  letterSpacing: "0.1em",
                  color: "var(--brand-green)",
                  textShadow: "0 0 10px rgba(0,255,0,0.5)",
                }}
              >
                ALECELL
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden md:flex items-center gap-6">
            {isAuthenticated && user?.role === "admin" && (
              <Link href="/admin">
                <span
                  className="flex items-center gap-1.5 text-sm font-semibold"
                  style={{
                    color: "var(--brand-green)",
                    textShadow: "0 0 10px rgba(0,255,0,0.45)",
                  }}
                >
                  <Shield size={16} />
                  Painel Admin
                </span>
              </Link>
            )}
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <span
                  style={{
                    color: isActive(link.href) ? "var(--brand-green)" : "rgba(255,255,255,0.75)",
                    fontWeight: isActive(link.href) ? 600 : 400,
                    fontSize: "0.9rem",
                    letterSpacing: "0.05em",
                    textShadow: isActive(link.href) ? "0 0 8px rgba(0,255,0,0.5)" : "none",
                    transition: "all 0.2s",
                    borderBottom: isActive(link.href) ? "2px solid var(--brand-green)" : "2px solid transparent",
                    paddingBottom: "2px",
                    cursor: "pointer",
                  }}
                  className="hover:text-neon"
                >
                  {link.label}
                </span>
              </Link>
            ))}
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-3">
            {/* Cart — button only, navigate programmatically */}
            <button
              className="relative p-2 rounded-lg transition-all"
              style={{ color: "rgba(255,255,255,0.8)" }}
              title="Carrinho"
              onClick={() => navigate("/carrinho")}
            >
              <ShoppingCart size={22} />
              {cartCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 flex items-center justify-center text-xs font-bold rounded-full"
                  style={{
                    background: "var(--brand-yellow)",
                    color: "#000",
                    width: 18,
                    height: 18,
                    fontSize: "0.65rem",
                    boxShadow: "0 0 6px rgba(255,255,0,0.5)",
                  }}
                >
                  {cartCount}
                </span>
              )}
            </button>

            {/* Account / Login */}
            <div className="relative" ref={loginRef}>
              <button
                onClick={() => setLoginOpen((v) => !v)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all btn-neon text-sm"
                style={{ fontSize: "0.85rem" }}
              >
                <User size={16} />
                <span className="hidden sm:inline">
                  {isAuthenticated ? (user?.name?.split(" ")[0] ?? "Conta") : "Entrar"}
                </span>
              </button>

              {/* Login / Account Dropdown */}
              {loginOpen && (
                <div
                  className="absolute right-0 mt-2 w-64 rounded-xl overflow-hidden z-50"
                  style={{
                    background: "linear-gradient(135deg, rgba(26,0,51,0.98) 0%, rgba(13,0,32,0.99) 100%)",
                    border: "1px solid rgba(0,255,0,0.3)",
                    boxShadow: "0 8px 32px rgba(0,0,0,0.8), 0 0 20px rgba(0,255,0,0.1)",
                  }}
                >
                  {isAuthenticated ? (
                    <div className="p-4">
                      <div className="flex items-center gap-3 mb-4 pb-3" style={{ borderBottom: "1px solid rgba(0,255,0,0.15)" }}>
                        <div
                          className="flex items-center justify-center rounded-full"
                          style={{ width: 40, height: 40, background: "rgba(0,255,0,0.1)", border: "1px solid rgba(0,255,0,0.3)" }}
                        >
                          <User size={20} style={{ color: "var(--brand-green)" }} />
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-white">{user?.name ?? "Usuário"}</p>
                          <p className="text-xs" style={{ color: "rgba(255,255,255,0.5)" }}>{user?.email ?? ""}</p>
                        </div>
                      </div>
                      {/* Meus Pedidos — button only, no Link wrapper */}
                      <button
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm mb-2 transition-all"
                        style={{ color: "rgba(255,255,255,0.8)", background: "rgba(255,255,255,0.05)" }}
                        onClick={() => { navigate("/pedidos"); setLoginOpen(false); }}
                      >
                        <Package size={16} />
                        Meus Pedidos
                      </button>
                      <button
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all"
                        style={{ color: "rgba(255,100,100,0.9)", background: "rgba(255,0,0,0.05)" }}
                        onClick={() => { logout(); setLoginOpen(false); }}
                      >
                        <LogOut size={16} />
                        Sair
                      </button>
                    </div>
                  ) : (
                    <div className="p-5">
                      <div className="mb-4 text-center">
                        <span
                          style={{
                            fontFamily: "Orbitron, sans-serif",
                            color: "var(--brand-green)",
                            fontWeight: 700,
                            fontSize: "1rem",
                            textShadow: "0 0 8px rgba(0,255,0,0.5)",
                          }}
                        >
                          ALECELL
                        </span>
                        <p className="text-xs mt-1" style={{ color: "rgba(255,255,255,0.5)" }}>
                          Entre para acessar sua conta
                        </p>
                      </div>
                      <a
                        href={getLoginUrl()}
                        className="block w-full text-center py-2.5 rounded-lg font-semibold text-sm transition-all btn-neon"
                        onClick={() => setLoginOpen(false)}
                      >
                        Entrar / Cadastrar
                      </a>
                      <p className="text-xs text-center mt-3" style={{ color: "rgba(255,255,255,0.35)" }}>
                        Login seguro (OAuth)
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button
              className="md:hidden p-2"
              style={{ color: "rgba(255,255,255,0.8)" }}
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div
            className="md:hidden py-4 border-t"
            style={{ borderColor: "rgba(0,255,0,0.15)" }}
          >
            {isAuthenticated && user?.role === "admin" && (
              <Link href="/admin">
                <div
                  className="flex items-center gap-2 px-4 py-3 text-sm font-semibold cursor-pointer"
                  style={{ color: "var(--brand-green)" }}
                  onClick={() => setMobileOpen(false)}
                >
                  <Shield size={16} />
                  Painel Admin
                </div>
              </Link>
            )}
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <div
                  className="block px-4 py-3 text-sm font-medium cursor-pointer"
                  style={{
                    color: isActive(link.href) ? "var(--brand-green)" : "rgba(255,255,255,0.75)",
                    borderLeft: isActive(link.href) ? "3px solid var(--brand-green)" : "3px solid transparent",
                  }}
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}

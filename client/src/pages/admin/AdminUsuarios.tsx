import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import AdminLayout from "./AdminLayout";
import { rotuloPapelUsuario } from "./adminUtils";
import { Shield, UserMinus } from "lucide-react";

export default function AdminUsuarios() {
  const utils = trpc.useUtils();
  const lista = trpc.admin.usuariosListar.useQuery(undefined, { retry: false });

  const definirPapel = trpc.admin.usuarioDefinirPapel.useMutation({
    onSuccess: async () => {
      await utils.admin.usuariosListar.invalidate();
      await utils.admin.dashboard.invalidate();
      await utils.auth.me.invalidate();
      toast.success("Papel atualizado.");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <AdminLayout titulo="Usuários">
      <p className="text-sm mb-4" style={{ color: "rgba(255,255,255,0.5)" }}>
        Promova usuários a administrador ou remova a permissão. Não é possível remover o último admin.
      </p>
      {lista.isLoading ? (
        <p style={{ color: "rgba(255,255,255,0.5)" }}>Carregando...</p>
      ) : (
        <div className="rounded-xl overflow-hidden border border-white/10">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: "rgba(0,255,0,0.08)" }}>
                <th className="text-left p-3 text-white/70">ID</th>
                <th className="text-left p-3 text-white/70">Nome</th>
                <th className="text-left p-3 text-white/70">Email</th>
                <th className="text-left p-3 text-white/70">Open ID</th>
                <th className="text-left p-3 text-white/70">Papel</th>
                <th className="text-left p-3 text-white/70">Cadastro</th>
                <th className="text-right p-3 text-white/70">Ações</th>
              </tr>
            </thead>
            <tbody>
              {(lista.data ?? []).map((u) => (
                <tr key={u.id} className="border-t border-white/5">
                  <td className="p-3 text-white">{u.id}</td>
                  <td className="p-3 text-white max-w-[140px] truncate">{u.name ?? "—"}</td>
                  <td className="p-3 max-w-[180px] truncate" style={{ color: "rgba(255,255,255,0.75)" }}>
                    {u.email ?? "—"}
                  </td>
                  <td className="p-3 text-xs max-w-[120px] truncate font-mono text-white/50">
                    {u.openId}
                  </td>
                  <td className="p-3" style={{ color: u.role === "admin" ? "var(--brand-green)" : "rgba(255,255,255,0.6)" }}>
                    {rotuloPapelUsuario(u.role)}
                  </td>
                  <td className="p-3 text-white/60 text-xs">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString("pt-BR") : "—"}
                  </td>
                  <td className="p-3 text-right space-x-1">
                    {u.role !== "admin" ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold"
                        style={{ color: "#000", background: "var(--brand-green)" }}
                        onClick={() => {
                          if (window.confirm(`Promover ${u.name ?? u.email ?? u.openId} a administrador?`)) {
                            definirPapel.mutate({ userId: u.id, role: "admin" });
                          }
                        }}
                      >
                        <Shield size={12} />
                        Admin
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs border border-red-400/50 text-red-300"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Remover permissão de admin de ${u.name ?? u.email ?? u.openId}?`
                            )
                          ) {
                            definirPapel.mutate({ userId: u.id, role: "user" });
                          }
                        }}
                      >
                        <UserMinus size={12} />
                        Remover admin
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {(lista.data?.length ?? 0) === 0 && (
            <p className="p-6 text-center" style={{ color: "rgba(255,255,255,0.4)" }}>
              Nenhum usuário.
            </p>
          )}
        </div>
      )}
    </AdminLayout>
  );
}

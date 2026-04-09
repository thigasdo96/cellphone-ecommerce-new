import { useRoute } from "wouter";
import AdminProdutoForm from "./AdminProdutoForm";

export default function AdminProdutoEditar() {
  const [, params] = useRoute("/admin/produtos/:id/editar");
  const id = params?.id ? Number(params.id) : NaN;
  if (Number.isNaN(id)) {
    return <p className="text-white p-8">ID inválido.</p>;
  }
  return <AdminProdutoForm modo="editar" produtoId={id} />;
}

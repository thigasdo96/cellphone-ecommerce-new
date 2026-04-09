import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import AdminLayout from "./AdminLayout";
import { gerarSlug } from "./adminUtils";

async function arquivoParaBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const r = reader.result as string;
      resolve({
        base64: r.includes(",") ? r.split(",")[1] ?? "" : r,
        mimeType: file.type || "image/jpeg",
      });
    };
    reader.onerror = () => reject(new Error("Falha ao ler arquivo"));
    reader.readAsDataURL(file);
  });
}

type Modo = "criar" | "editar";

type Props = {
  modo: Modo;
  produtoId?: number;
};

export default function AdminProdutoForm({ modo, produtoId }: Props) {
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const categorias = trpc.products.categories.useQuery();
  const existente = trpc.admin.produtoPorId.useQuery(
    { id: produtoId! },
    { enabled: modo === "editar" && produtoId != null && !Number.isNaN(produtoId) }
  );

  const [nome, setNome] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [descricao, setDescricao] = useState("");
  const [preco, setPreco] = useState("");
  const [estoque, setEstoque] = useState(0);
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [armazenamento, setArmazenamento] = useState("");
  const [ram, setRam] = useState("");
  const [cor, setCor] = useState("");
  const [desconto, setDesconto] = useState(0);
  const [categoriaId, setCategoriaId] = useState<number | "">("");
  const [imageUrl, setImageUrl] = useState("");
  const [ativo, setAtivo] = useState(true);
  const [arquivoImagem, setArquivoImagem] = useState<File | null>(null);

  useEffect(() => {
    if (modo === "criar" && nome && !slugManual) {
      setSlug(gerarSlug(nome));
    }
  }, [nome, modo, slugManual]);

  useEffect(() => {
    const p = existente.data;
    if (!p || modo !== "editar") return;
    setNome(p.name);
    setSlug(p.slug);
    setSlugManual(true);
    setDescricao(p.description ?? "");
    setPreco(p.price);
    setEstoque(p.stock);
    setMarca(p.brand ?? "");
    setModelo(p.model ?? "");
    setArmazenamento(p.storage ?? "");
    setRam(p.ram ?? "");
    setCor(p.color ?? "");
    setDesconto(p.discount ?? 0);
    setCategoriaId(p.categoryId);
    setImageUrl(p.imageUrl ?? "");
    setAtivo(p.isActive);
  }, [existente.data, modo]);

  const uploadImg = trpc.admin.produtoUploadImagem.useMutation();

  const criar = trpc.admin.produtoCriar.useMutation({
    onSuccess: async (data) => {
      await utils.admin.produtosListar.invalidate();
      await utils.products.list.invalidate();
      toast.success("Produto criado.");
      if (arquivoImagem && data.productId) {
        try {
          const { base64, mimeType } = await arquivoParaBase64(arquivoImagem);
          await uploadImg.mutateAsync({
            productId: data.productId,
            base64,
            mimeType,
          });
          toast.success("Imagem enviada.");
        } catch (e: unknown) {
          toast.error(e instanceof Error ? e.message : "Falha no upload da imagem");
        }
      }
      navigate("/admin/produtos");
    },
    onError: (e) => toast.error(e.message),
  });

  const atualizar = trpc.admin.produtoAtualizar.useMutation({
    onSuccess: async () => {
      await utils.admin.produtosListar.invalidate();
      await utils.admin.produtoPorId.invalidate({ id: produtoId! });
      await utils.products.list.invalidate();
      toast.success("Produto atualizado.");
      if (arquivoImagem && produtoId) {
        try {
          const { base64, mimeType } = await arquivoParaBase64(arquivoImagem);
          await uploadImg.mutateAsync({
            productId: produtoId,
            base64,
            mimeType,
          });
          toast.success("Imagem enviada.");
        } catch (e: unknown) {
          toast.error(e instanceof Error ? e.message : "Falha no upload");
        }
      }
      navigate("/admin/produtos");
    },
    onError: (e) => toast.error(e.message),
  });

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (categoriaId === "") {
      toast.error("Selecione uma categoria.");
      return;
    }
    const payload = {
      categoryId: categoriaId as number,
      name: nome.trim(),
      slug: slug.trim(),
      description: descricao.trim() || undefined,
      price: preco.trim(),
      stock: estoque,
      brand: marca.trim() || undefined,
      model: modelo.trim() || undefined,
      storage: armazenamento.trim() || undefined,
      ram: ram.trim() || undefined,
      color: cor.trim() || undefined,
      discount: desconto,
      imageUrl: imageUrl.trim() || undefined,
      isActive: ativo,
    };
    if (modo === "criar") {
      criar.mutate(payload);
    } else if (produtoId != null) {
      atualizar.mutate({ id: produtoId, ...payload });
    }
  }

  const carregando = modo === "editar" && existente.isLoading;

  return (
    <AdminLayout titulo={modo === "criar" ? "Novo produto" : "Editar produto"}>
      {carregando ? (
        <p style={{ color: "rgba(255,255,255,0.5)" }}>Carregando...</p>
      ) : (
        <form onSubmit={enviar} className="max-w-xl space-y-4">
          <div>
            <label className="block text-xs text-white/60 mb-1">Nome *</label>
            <input
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-white/60 mb-1">Slug (URL) *</label>
            <input
              required
              value={slug}
              onChange={(e) => {
                setSlugManual(true);
                setSlug(e.target.value);
              }}
              className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-white/60 mb-1">Descrição</label>
            <textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={4}
              className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-white/60 mb-1">Preço (R$) *</label>
              <input
                required
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 mb-1">Estoque *</label>
              <input
                type="number"
                min={0}
                required
                value={estoque}
                onChange={(e) => setEstoque(parseInt(e.target.value, 10) || 0)}
                className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-white/60 mb-1">Desconto %</label>
              <input
                type="number"
                min={0}
                max={100}
                value={desconto}
                onChange={(e) => setDesconto(parseInt(e.target.value, 10) || 0)}
                className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 mb-1">Categoria *</label>
              <select
                required
                value={categoriaId}
                onChange={(e) => setCategoriaId(e.target.value ? Number(e.target.value) : "")}
                className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
              >
                <option value="">Selecione...</option>
                {(categorias.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-white/60 mb-1">Marca</label>
              <input
                value={marca}
                onChange={(e) => setMarca(e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 mb-1">Modelo</label>
              <input
                value={modelo}
                onChange={(e) => setModelo(e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-white/60 mb-1">Armazenamento</label>
              <input
                value={armazenamento}
                onChange={(e) => setArmazenamento(e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 mb-1">RAM</label>
              <input
                value={ram}
                onChange={(e) => setRam(e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-white/60 mb-1">Cor</label>
              <input
                value={cor}
                onChange={(e) => setCor(e.target.value)}
                className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-white/60 mb-1">URL da imagem (opcional)</label>
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full rounded-lg px-3 py-2 text-sm bg-white/5 border border-white/10 text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-white/60 mb-1">Ou enviar arquivo de imagem</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setArquivoImagem(e.target.files?.[0] ?? null)}
              className="text-sm text-white/70"
            />
          </div>
          {modo === "editar" && (
            <label className="flex items-center gap-2 text-sm text-white">
              <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
              Produto ativo no catálogo
            </label>
          )}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              className="btn-yellow px-6 py-2 rounded-xl font-bold text-sm"
              disabled={criar.isPending || atualizar.isPending}
            >
              {modo === "criar" ? "Salvar" : "Atualizar"}
            </button>
            <Link href="/admin/produtos">
              <span className="inline-block px-6 py-2 rounded-xl text-sm border border-white/20 text-white/70 cursor-pointer">
                Cancelar
              </span>
            </Link>
          </div>
        </form>
      )}
    </AdminLayout>
  );
}

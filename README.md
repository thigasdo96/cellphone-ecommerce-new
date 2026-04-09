# ALECELL — E-commerce de celulares

Projeto de e-commerce focado em celulares **Apple** e **Xiaomi**, com área de conserto e integração a mapas. Desenvolvido como trabalho acadêmico (TCC), com código direto e comentários em português.

## Stack

- **Frontend:** React 19, Vite 7, Tailwind CSS, Wouter
- **Backend:** Node.js, Express, **tRPC** (API tipada)
- **Banco:** MySQL com **Drizzle ORM**
- **Auth:** OAuth (portal configurável via `VITE_OAUTH_PORTAL_URL` e `VITE_APP_ID`) + sessão em cookie JWT

> Este repositório usa **Node/TypeScript**, não ASP.NET Core. Se você tiver um fork em C#, mantenha a mesma regra de negócio descrita abaixo.

## Funcionalidades

- Catálogo com **paginação (até 12 itens por página)**, filtro por categoria, busca por nome e ordenação por preço
- Carrinho com limite de quantidade por item, checagem de estoque e validação de produto ativo
- Checkout com **endereço de entrega obrigatório** e parcelamento no **sistema Price** (1,99% a.m. quando parcelado)
- Pedidos, avaliações de produtos (usuário logado), notificação ao dono da loja (quando a API Forge estiver configurada)
- **Painel administrador** (`/admin`): dashboard com totais, últimos pedidos e estoque baixo; CRUD de produtos; lista de pedidos com alteração de status; gestão de usuários (promover/remover admin). Acesso apenas para `role = admin` no tRPC (`adminProcedure`).

### Como virar administrador

1. **Variável `OWNER_OPEN_ID`** — no primeiro login, se o `openId` do OAuth for igual a `OWNER_OPEN_ID` no `.env`, o usuário recebe `admin` automaticamente (`server/db.ts`).
2. **Outro admin** — na página **Admin → Usuários**, um admin pode promover um usuário.
3. **SQL manual** — veja `drizzle/seed_promover_admin.sql` para `UPDATE users SET role = 'admin' WHERE email = '...'`.

Papéis no banco: `user` (cliente) e `admin` (equivalente a Cliente/Admin do roteiro MVC).

## Requisitos

- Node.js 20+
- [pnpm](https://pnpm.io/) (recomendado; o projeto fixa a versão em `package.json`)

## Instalação rápida

```bash
pnpm install
```

Configure o arquivo `.env` (veja `INSTRUCOES_INSTALACAO.md`).

```bash
pnpm dev
```

A aplicação sobe em `http://localhost:3000` (ou próxima porta livre).

## Scripts

| Comando        | Descrição                    |
|----------------|------------------------------|
| `pnpm dev`     | Servidor + Vite em modo dev  |
| `pnpm build`   | Build front + bundle server  |
| `pnpm start`   | Produção (`dist/index.js`)   |
| `pnpm check`   | Verificação TypeScript       |
| `pnpm test`    | Testes (Vitest)              |
| `pnpm db:push` | Migrações Drizzle (ajustar)  |

## Variáveis de ambiente principais

- `DATABASE_URL` — conexão MySQL (`mysql://user:pass@host:3306/db`)
- `JWT_SECRET` ou equivalente usado em `server/_core/env.ts` para assinatura do cookie
- `VITE_OAUTH_PORTAL_URL`, `VITE_APP_ID` — login OAuth no front
- `OWNER_OPEN_ID` — opcional; openId OAuth que será sempre tratado como administrador
- `ALLOW_CORS=1` — opcional, se o front e a API estiverem em origens diferentes

## Licença

MIT

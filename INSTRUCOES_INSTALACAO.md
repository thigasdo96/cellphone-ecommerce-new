# Instruções de instalação — ALECELL

## 1. Clonar o repositório

```bash
git clone https://github.com/SEU_USUARIO/alecell-ecommerce.git
cd alecell-ecommerce
```

## 2. Dependências

Com [pnpm](https://pnpm.io/installation):

```bash
pnpm install
```

## 3. Banco de dados MySQL

1. Crie um banco vazio (ex.: `alecell`).
2. Defina `DATABASE_URL` no `.env`:

   ```env
   DATABASE_URL=mysql://usuario:senha@localhost:3306/alecell
   ```

3. Aplique o schema e migrações:

   - Opção A — **Drizzle Kit** (recomendado se já usa o projeto):

     ```bash
     pnpm db:push
     ```

   - Opção B — Executar manualmente os arquivos em `drizzle/` na ordem do `drizzle/meta/_journal.json`, incluindo `0002_add_delivery_address.sql` para a coluna `deliveryAddress` em `orders`.

4. Índices extras definidos em `drizzle/schema.ts` podem ser aplicados com `pnpm exec drizzle-kit push` (sincroniza o schema com o banco).

## 4. Variáveis de ambiente

Copie um `.env` de exemplo se existir no repositório, ou crie com:

- Credenciais do MySQL (`DATABASE_URL`)
- Segredo para JWT / cookie (conforme `server/_core/env.ts`)
- `VITE_OAUTH_PORTAL_URL` e `VITE_APP_ID` para tela de login
- Opcional: APIs Forge (`BUILT_IN_FORGE_*`) para upload de imagens e notificações

**Não commite** arquivos com senhas reais.

## 5. Executar em desenvolvimento

```bash
pnpm dev
```

Abra o navegador em `http://localhost:3000`.

## 6. Build de produção

```bash
pnpm build
pnpm start
```

O servidor escuta a porta em `PORT` (padrão `3000`).

## 7. Deploy

- Hospede o Node em um VPS ou PaaS (Railway, Render, VPS Linux, etc.).
- Defina as mesmas variáveis de ambiente do `.env`.
- Execute `pnpm build` no pipeline e `pnpm start` no processo principal.
- Coloque um reverse proxy (Nginx, Caddy) com HTTPS na frente do Node.
- Se o front for servido de outro domínio, use `ALLOW_CORS=1` e configure origens com segurança (evite `*` em produção com cookies).

## 8. Repositório Git remoto

Se ainda não conectou ao GitHub:

```bash
git remote add origin https://github.com/SEU_USUARIO/alecell-ecommerce.git
git branch -M main
git push -u origin main
```

Substitua `SEU_USUARIO` pelo seu usuário.

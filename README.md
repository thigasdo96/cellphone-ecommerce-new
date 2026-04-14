# ALECELL — E-commerce de celulares

E-commerce focado em **Apple** e **Xiaomi**.

## Projetos

- **`CellphoneEcommerce.API/`** — API REST em **ASP.NET Core** (C#): autenticação JWT, produtos, categorias, etc. É o backend principal.
- **`client/`** — interface **React** (Vite). Ainda contém referências ao antigo tRPC/Node; o consumo deve ser migrado para a API C#.

## Frontend (React)

```bash
pnpm install
pnpm dev
```

`pnpm build` gera os estáticos em `dist/public`. `pnpm start` usa `vite preview`.

## API (C#)

```bash
cd CellphoneEcommerce.API
dotnet run
```

Configure `appsettings.json` / secrets (connection string, JWT).

## Opcional: MVC C#

Em `mvc-csharp/` há uma versão **ASP.NET Core MVC** com Razor (loja + admin), separada da Web API.

## Licença

MIT

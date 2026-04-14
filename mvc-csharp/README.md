# ALECELL — ASP.NET Core MVC (C#)

Versão **Model-View-Controller** em **C#** do e-commerce, com **Entity Framework Core** e **MySQL (Pomelo)**. O projeto Node/React original permanece na raiz do repositório; esta pasta é uma implementação paralela.

## Requisitos

- [.NET SDK](https://dotnet.microsoft.com/download) (10.x, conforme o `TargetFramework` do projeto)
- MySQL 8 com um banco vazio (ex.: `alecell`)

## Configuração

1. Ajuste a connection string em `Alecell.Web/appsettings.json` (`ConnectionStrings:DefaultConnection`).

2. Opcional: `OwnerOpenId` — se o usuário fizer login com esse OpenId (campo na tela de login), o papel será **admin** (equivalente ao fluxo do projeto Node).

3. Migrações (criar/atualizar tabelas):

   ```bash
   cd Alecell.Web
   dotnet ef database update
   ```

   Em desenvolvimento, o app tenta aplicar `Migrate()` e o **seed** mínimo na subida; se o MySQL não estiver disponível, a mensagem é ignorada no console e a UI ainda pode subir.

## Executar

```bash
cd Alecell.Web
dotnet run
```

Abra o endereço indicado no console (ex.: `https://localhost:7xxx`). A rota padrão é a **loja** (`Products/Index`).

## Funcionalidades principais

- Catálogo com filtros (categoria, busca, ordenação, paginação)
- Carrinho e checkout com parcelamento **1,99% a.m.** (regra alinhada ao Node)
- Pedidos do usuário
- Login por **OpenId + nome + e-mail** (simula callback OAuth; em produção, substitua por OpenId Connect / provedor real)
- Área **Admin** (papel `admin`): dashboard, produtos, pedidos, usuários

## Banco já criado pelo Drizzle (Node)

Se você já usa o mesmo MySQL com tabelas do projeto TypeScript, o `dotnet ef database update` pode falhar por conflito de esquema. Use um **banco novo** só para o MVC ou alinhe migrações manualmente.

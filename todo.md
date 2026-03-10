# Project TODO - ALECELL E-commerce

## Backend / Database
- [x] Schema: tabelas products, categories, cart, cart_items, orders, order_items, reviews
- [x] DB helpers: produtos, carrinho, pedidos, avaliações
- [x] Router: produtos (listar, buscar, detalhes, seed, upload imagem, avaliações)
- [x] Router: carrinho (adicionar, remover, listar, limpar, atualizar quantidade)
- [x] Router: pedidos (criar, listar, detalhes)
- [x] Router: parcelamento (calcular parcelas com juros)
- [x] Upload de imagem de produto via S3
- [x] Notificação ao proprietário em novo pedido

## Frontend - Layout & Navegação
- [x] Paleta de cores roxo escuro / verde neon / amarelo no index.css
- [x] Navbar com logo, links, ícone carrinho e botão conta/login
- [x] Modal de login no canto superior (dropdown estilo Figma)
- [x] Rotas: Home, Catálogo, Produto, Carrinho, Parcelamento, Mapa, Pedidos

## Frontend - Páginas
- [x] Home: banner hero, destaques, seção "Sobre a loja", features
- [x] Catálogo: grid de cards com filtro por categoria e busca
- [x] Detalhes do produto: imagem, descrição, preço, avaliações, botão carrinho, parcelamento
- [x] Carrinho: lista de itens, quantidade, total, botão finalizar
- [x] Parcelamento: seleção de parcelas, métodos de pagamento, resumo, confirmação
- [x] Mapa: Google Maps com localização da loja e informações de contato
- [x] Página de confirmação de pedido (inline na página de parcelamento)
- [x] Página de Meus Pedidos

## Testes
- [x] Vitest: produtos router (categories, list, detail)
- [x] Vitest: carrinho router (get)
- [x] Vitest: parcelamento (calculate, juros, à vista)
- [x] Vitest: auth (me, logout)

## Ajustes de Marca e Serviços
- [x] Renomear ALLCELL → ALECELL em todos os arquivos
- [x] Ajustar produtos seed para Apple e Xiaomi apenas
- [x] Adicionar página de Conserto de Celulares
- [x] Adicionar link "Conserto" na Navbar
- [x] Adicionar seção de conserto na Home

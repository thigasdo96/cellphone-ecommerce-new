import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Catalogo from "./pages/Catalogo";
import Produto from "./pages/Produto";
import Carrinho from "./pages/Carrinho";
import Parcelamento from "./pages/Parcelamento";
import Mapa from "./pages/Mapa";
import Pedidos from "./pages/Pedidos";
import Conserto from "./pages/Conserto";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProdutos from "./pages/admin/AdminProdutos";
import AdminProdutoNovo from "./pages/admin/AdminProdutoNovo";
import AdminProdutoEditar from "./pages/admin/AdminProdutoEditar";
import AdminPedidos from "./pages/admin/AdminPedidos";
import AdminPedidoDetalhe from "./pages/admin/AdminPedidoDetalhe";
import AdminUsuarios from "./pages/admin/AdminUsuarios";

/** Rotas da loja (com Navbar principal) */
function LojaRouter() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/catalogo" component={Catalogo} />
          <Route path="/produto/:slug" component={Produto} />
          <Route path="/carrinho" component={Carrinho} />
          <Route path="/parcelamento" component={Parcelamento} />
          <Route path="/mapa" component={Mapa} />
          <Route path="/pedidos" component={Pedidos} />
          <Route path="/conserto" component={Conserto} />
          <Route path="/404" component={NotFound} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/admin/produtos/novo" component={AdminProdutoNovo} />
      <Route path="/admin/produtos/:id/editar" component={AdminProdutoEditar} />
      <Route path="/admin/produtos" component={AdminProdutos} />
      <Route path="/admin/pedidos/:orderId" component={AdminPedidoDetalhe} />
      <Route path="/admin/pedidos" component={AdminPedidos} />
      <Route path="/admin/usuarios" component={AdminUsuarios} />
      <Route path="/admin" component={AdminDashboard} />
      <Route component={LojaRouter} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

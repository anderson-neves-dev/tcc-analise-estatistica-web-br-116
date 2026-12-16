import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LayoutPrincipal } from "./componentes/layout/LayoutPrincipal";

// Cada página é baixada só quando alguém abre: quem vê o painel não precisa carregar o código do mapa.
// O aviso de "carregando" fica no LayoutPrincipal.
const PaginaPainel = lazy(() => import("./paginas/PaginaPainel").then((m) => ({ default: m.PaginaPainel })));
const PaginaMapa = lazy(() => import("./paginas/PaginaMapa").then((m) => ({ default: m.PaginaMapa })));
const PaginaComoFoiFeito = lazy(() => import("./paginas/PaginaComoFoiFeito").then((m) => ({ default: m.PaginaComoFoiFeito })));
const PaginaDicionario = lazy(() => import("./paginas/PaginaDicionario").then((m) => ({ default: m.PaginaDicionario })));
const PaginaSobre = lazy(() => import("./paginas/PaginaSobre").then((m) => ({ default: m.PaginaSobre })));
const PaginaNaoEncontrada = lazy(() => import("./paginas/PaginaNaoEncontrada").then((m) => ({ default: m.PaginaNaoEncontrada })));

export function App() {
  return (
    <Routes>
      <Route element={<LayoutPrincipal />}>
        <Route index element={<Navigate to="/painel" replace />} />
        <Route path="painel" element={<PaginaPainel />} />
        <Route path="mapa" element={<PaginaMapa />} />
        <Route path="como-foi-feito" element={<PaginaComoFoiFeito />} />
        <Route path="dicionario" element={<PaginaDicionario />} />
        <Route path="sobre" element={<PaginaSobre />} />
        <Route path="*" element={<PaginaNaoEncontrada />} />
      </Route>
    </Routes>
  );
}

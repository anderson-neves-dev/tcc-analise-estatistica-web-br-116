import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { BarraDeNavegacao } from "./BarraDeNavegacao";
import { Rodape } from "./Rodape";
import { LimiteDeErro } from "../comum/LimiteDeErro";
import { Carregando } from "../comum/EstadoDaConsulta";

export function LayoutPrincipal() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:z-[2000] focus:bg-faixa focus:p-2">
        Pular para o conteúdo
      </a>
      <BarraDeNavegacao />
      <main id="conteudo" className="flex-1">
        <LimiteDeErro key={pathname}>
          <Suspense
            fallback={
              <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
                <Carregando altura={320} rotulo="Carregando página" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </LimiteDeErro>
      </main>
      <Rodape />
    </div>
  );
}

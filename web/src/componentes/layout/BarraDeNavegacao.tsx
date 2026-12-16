import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { EscudoBr116 } from "./EscudoBr116";
import { ITENS_DO_MENU } from "./ItensDoMenu";

const classeDoLink = ({ isActive }: { isActive: boolean }) =>
  [
    "block px-1 py-1 text-[15px] font-semibold border-b-2 transition-colors",
    isActive ? "text-white border-faixa" : "text-white/70 border-transparent hover:text-white",
  ].join(" ");

export function BarraDeNavegacao() {
  const [menuAbertoNoCelular, setMenuAbertoNoCelular] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMenuAbertoNoCelular(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-[1100] bg-asfalto">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
        <Link to="/painel" className="flex items-center gap-3 rounded-sm">
          <EscudoBr116 />
          <span className="leading-tight">
            <span className="block text-lg font-bold text-white">BR-116 na Bahia</span>
            <span className="block text-xs text-white/65">Acidentes em pista simples e duplicada</span>
          </span>
        </Link>

        <nav aria-label="Menu principal" className="hidden md:block">
          <ul className="flex items-center gap-6">
            {ITENS_DO_MENU.map((item) => (
              <li key={item.caminho}>
                <NavLink to={item.caminho} className={classeDoLink}>
                  {item.rotulo}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          className="rounded p-2 text-white md:hidden"
          aria-expanded={menuAbertoNoCelular}
          aria-controls="menu-celular"
          aria-label={menuAbertoNoCelular ? "Fechar menu" : "Abrir menu"}
          onClick={() => setMenuAbertoNoCelular((aberto) => !aberto)}
        >
          {menuAbertoNoCelular ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {menuAbertoNoCelular && (
        <nav id="menu-celular" aria-label="Menu principal" className="border-t border-white/10 px-4 pb-4 md:hidden">
          <ul className="flex flex-col gap-1 pt-2">
            {ITENS_DO_MENU.map((item) => (
              <li key={item.caminho}>
                <NavLink to={item.caminho} className={classeDoLink}>
                  {item.rotulo}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* Faixa dupla amarela: a marca que separa os sentidos numa pista simples */}
      <div
        aria-hidden="true"
        className="h-1.5 bg-[linear-gradient(to_bottom,var(--color-faixa)_0_2px,var(--color-asfalto)_2px_4px,var(--color-faixa)_4px_6px)]"
      />
    </header>
  );
}

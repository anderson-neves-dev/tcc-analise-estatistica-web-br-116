import { Link } from "react-router-dom";
import { ContainerDaPagina } from "../componentes/layout/ContainerDaPagina";

export function PaginaNaoEncontrada() {
  return (
    <ContainerDaPagina largura="estreita" className="py-20">
      <h1 className="text-3xl font-bold tracking-tight text-tinta">Página não encontrada</h1>
      <p className="mt-3 text-lg text-tinta-secundaria">Este endereço não existe no site. Confira o link ou volte para o painel.</p>
      <Link to="/painel" className="mt-6 inline-block rounded-md bg-placa px-4 py-2 font-semibold text-white hover:bg-placa-escura">
        Ir para o painel
      </Link>
    </ContainerDaPagina>
  );
}

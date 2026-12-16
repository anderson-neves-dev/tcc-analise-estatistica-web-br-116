import { Link } from "react-router-dom";

export function Rodape() {
  return (
    <footer className="border-t border-linha bg-superficie">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-sm text-tinta-suave sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          Pesquisa de TCC do Bacharelado em Sistemas de Informação do IFBA. Dados abertos da PRF, do DNIT e da ANTT.
        </p>
        <Link to="/sobre" className="font-semibold text-placa hover:underline">
          Sobre o projeto
        </Link>
      </div>
    </footer>
  );
}

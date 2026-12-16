import { useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { DICIONARIO_DE_DADOS } from "../dados/dicionarioDeDados";
import { FONTES_DE_DADOS, type IdentificadorDaFonte } from "../dados/fontesDeDados";
import { CabecalhoDaPagina } from "../componentes/layout/CabecalhoDaPagina";
import { ContainerDaPagina } from "../componentes/layout/ContainerDaPagina";
import { TabelaDoDicionario } from "../componentes/dicionario/TabelaDoDicionario";

const semAcento = (texto: string) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function PaginaDicionario() {
  const [fonteSelecionada, setFonteSelecionada] = useState<IdentificadorDaFonte>("prf");
  const [busca, setBusca] = useState("");
  const fonte = FONTES_DE_DADOS.find((item) => item.id === fonteSelecionada)!;
  const termo = semAcento(busca.trim());
  const camposFiltrados = DICIONARIO_DE_DADOS[fonteSelecionada].filter(
    (campo) => !termo || semAcento(`${campo.nome} ${campo.descricao} ${campo.observacao ?? ""}`).includes(termo),
  );

  return (
    <ContainerDaPagina>
      <CabecalhoDaPagina
        titulo="Dicionário de dados"
        descricao="O que significa cada campo das bases brutas, do jeito que chegam das fontes oficiais. A coluna Usado marca os campos que entram nas análises."
      />

      <div role="tablist" aria-label="Base de dados" className="flex flex-wrap gap-2 border-b border-linha">
        {FONTES_DE_DADOS.map((item) => {
          const selecionada = item.id === fonteSelecionada;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`aba-${item.id}`}
              aria-selected={selecionada}
              aria-controls="painel-do-dicionario"
              onClick={() => setFonteSelecionada(item.id)}
              className={[
                "-mb-px border-b-[3px] px-3 pb-2.5 pt-1 text-left transition-colors",
                selecionada ? "border-faixa text-tinta" : "border-transparent text-tinta-secundaria hover:text-tinta",
              ].join(" ")}
            >
              <span className="block text-base font-bold">{item.sigla}</span>
              <span className="block text-xs">{DICIONARIO_DE_DADOS[item.id].length} campos</span>
            </button>
          );
        })}
      </div>

      <section id="painel-do-dicionario" role="tabpanel" aria-labelledby={`aba-${fonte.id}`} className="mt-6">
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="text-xl font-bold tracking-tight text-tinta">{fonte.nome}</h2>
            <p className="mt-1 text-tinta-secundaria">
              {fonte.orgao}. {fonte.paraQueServe}
            </p>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {fonte.links.map((link) => (
                <li key={link.endereco}>
                  <a href={link.endereco} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-placa hover:underline">
                    {link.rotulo}
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <label className="relative block w-full lg:w-72">
            <span className="sr-only">Buscar campo</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tinta-suave" aria-hidden="true" />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar campo"
              className="w-full rounded-md border border-linha bg-superficie py-2 pl-9 pr-3 text-sm text-tinta placeholder:text-tinta-suave"
            />
          </label>
        </div>

        <TabelaDoDicionario campos={camposFiltrados} />
        <p className="mt-3 text-xs text-tinta-suave">
          Os exemplos mostram o formato em que o valor aparece no arquivo; não são registros reais.
        </p>
      </section>
    </ContainerDaPagina>
  );
}

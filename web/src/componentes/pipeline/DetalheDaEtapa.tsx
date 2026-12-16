import type { EtapaDoPipeline } from "../../dados/etapasDoPipeline";

export function DetalheDaEtapa({ etapa, numero }: { etapa: EtapaDoPipeline; numero: number }) {
  return (
    <article className="grid gap-6 rounded-lg border border-linha bg-superficie p-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" aria-live="polite">
      <div>
        <h3 className="text-xl font-bold tracking-tight text-tinta">
          Etapa {numero}: {etapa.titulo}
        </h3>
        <p className="mt-2 text-tinta-secundaria">{etapa.resumo}</p>
        <ul className="mt-4 space-y-2">
          {etapa.detalhes.map((detalhe) => (
            <li key={detalhe} className="flex gap-3 leading-relaxed text-tinta">
              <span aria-hidden="true" className="mt-2.5 h-0.5 w-3 shrink-0 bg-faixa" />
              {detalhe}
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-5">
        <div>
          <h4 className="text-sm font-semibold text-tinta-secundaria">Ferramentas</h4>
          <dl className="mt-2 divide-y divide-linha rounded-md border border-linha">
            {etapa.ferramentas.map((ferramenta) => (
              <div key={ferramenta.nome} className="flex items-baseline justify-between gap-3 px-3 py-1.5 text-sm">
                <dt className="font-semibold text-tinta">{ferramenta.nome}</dt>
                <dd className="text-right text-tinta-secundaria">{ferramenta.papel}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-tinta-secundaria">Arquivos do projeto</h4>
          <ul className="mt-2 space-y-1">
            {etapa.arquivos.map((arquivo) => (
              <li key={arquivo}>
                <code className="rounded bg-papel px-1.5 py-0.5 text-[13px] text-tinta">{arquivo}</code>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}

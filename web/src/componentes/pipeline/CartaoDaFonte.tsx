import { ExternalLink } from "lucide-react";
import type { FonteDeDados } from "../../dados/fontesDeDados";

export function CartaoDaFonte({ fonte }: { fonte: FonteDeDados }) {
  return (
    <article className="flex flex-col rounded-lg border border-linha bg-superficie p-5">
      <p className="text-sm font-semibold text-placa">{fonte.orgao}</p>
      <h3 className="mt-1 text-lg font-bold leading-snug tracking-tight text-tinta">{fonte.nome}</h3>
      <p className="mt-2 text-sm leading-relaxed text-tinta-secundaria">{fonte.paraQueServe}</p>
      <p className="mt-3 text-sm text-tinta">
        <span className="font-semibold">Período usado:</span> {fonte.periodo}
      </p>

      <h4 className="mt-4 text-sm font-semibold text-tinta-secundaria">Como o arquivo chega</h4>
      <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed text-tinta">
        {fonte.formato.map((item) => (
          <li key={item} className="flex gap-2.5">
            <span aria-hidden="true" className="mt-2 h-0.5 w-2.5 shrink-0 bg-faixa" />
            {item}
          </li>
        ))}
      </ul>

      <figure className="mt-4">
        <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-md bg-asfalto p-3 text-[12px] leading-relaxed text-white/90">
          <code>{fonte.cabecalhoBruto}</code>
        </pre>
        <figcaption className="mt-1.5 text-xs text-tinta-suave">{fonte.legendaDoCabecalho}</figcaption>
      </figure>

      <ul className="mt-auto space-y-1 pt-4">
        {fonte.links.map((link) => (
          <li key={link.endereco}>
            <a href={link.endereco} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-placa hover:underline">
              {link.rotulo}
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </article>
  );
}

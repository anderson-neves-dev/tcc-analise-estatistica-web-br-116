import { ROTULOS_DOS_GRUPOS } from "../../constantes/grupos";
import { useDetalheDoAcidente } from "../../ganchos/useDadosDaApi";
import { formatarData, formatarNumero, nomeProprio } from "../../utilitarios/formatacao";

/** Conteúdo do balão que abre ao clicar num acidente no mapa. */
export function DetalheDoAcidente({ id, ano }: { id: number; ano: number }) {
  const { data: acidente, isLoading, error } = useDetalheDoAcidente(id, ano);

  if (isLoading) return <p className="text-sm text-tinta-secundaria">Carregando…</p>;
  if (error || !acidente) return <p className="text-sm text-tinta-secundaria">Não foi possível abrir este acidente.</p>;

  const linhas: [string, string][] = [
    ["Tipo", acidente.tipo],
    ["Causa", acidente.causa],
    ["Local", `km ${formatarNumero(acidente.km, 1)}, ${nomeProprio(acidente.municipio)}`],
    ["Pista", ROTULOS_DOS_GRUPOS[acidente.grupo]],
    ["Mortos", formatarNumero(acidente.mortos)],
    ["Feridos graves", formatarNumero(acidente.feridos_graves)],
    ["Veículos", formatarNumero(acidente.veiculos)],
    ["Condição", `${acidente.fase_dia}, ${acidente.condicao_meteorologica.toLowerCase()}`],
  ];

  return (
    <div className="min-w-56 font-sans">
      <p className="text-base font-bold text-tinta">
        {formatarData(acidente.data)}
        {acidente.horario && <span className="font-normal text-tinta-secundaria"> às {acidente.horario.slice(0, 5)}</span>}
      </p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[13px]">
        {linhas.map(([rotulo, valor]) => (
          <div key={rotulo} className="contents">
            <dt className="text-tinta-suave">{rotulo}</dt>
            <dd className="text-tinta">{valor}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[11px] text-tinta-suave">Registro {acidente.id} da PRF</p>
    </div>
  );
}

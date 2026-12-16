import { ROTULOS_DOS_GRUPOS, PRIMEIRO_ANO_COM_COORDENADAS } from "../../constantes/grupos";
import type { Grupo, Periodo } from "../../tipos/api";
import { formatarNumero } from "../../utilitarios/formatacao";
import { FiltroDePeriodo } from "../comum/FiltroDePeriodo";
import { SeletorDeOpcoes } from "../comum/SeletorDeOpcoes";
import type { ModoDoMapa } from "./LegendaDoMapa";

export interface FiltrosDoMapaSelecionados {
  modo: ModoDoMapa;
  periodo: Periodo;
  grupo: Grupo | "todos";
  apenasFatais: boolean;
  pesoPorMortos: boolean;
}

interface PropriedadesDosFiltros {
  filtros: FiltrosDoMapaSelecionados;
  aoMudar: (filtros: FiltrosDoMapaSelecionados) => void;
  totalDeAcidentes?: number;
  carregando: boolean;
}

function CaixaDeMarcar({ rotulo, marcada, aoMudar }: { rotulo: string; marcada: boolean; aoMudar: (marcada: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-tinta">
      <input type="checkbox" className="size-4 accent-placa" checked={marcada} onChange={(e) => aoMudar(e.target.checked)} />
      {rotulo}
    </label>
  );
}

export function FiltrosDoMapa({ filtros, aoMudar, totalDeAcidentes, carregando }: PropriedadesDosFiltros) {
  const mudar = (parcial: Partial<FiltrosDoMapaSelecionados>) => aoMudar({ ...filtros, ...parcial });

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-sm font-semibold text-tinta-secundaria">Como mostrar</p>
        <SeletorDeOpcoes
          rotuloAcessivel="Modo do mapa"
          valorSelecionado={filtros.modo}
          aoMudar={(modo) => mudar({ modo })}
          opcoes={[
            { valor: "calor", rotulo: "Mapa de calor" },
            { valor: "pontos", rotulo: "Cada acidente" },
          ]}
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-tinta-secundaria">Período</p>
        <FiltroDePeriodo periodo={filtros.periodo} aoMudar={(periodo) => mudar({ periodo })} primeiroAno={PRIMEIRO_ANO_COM_COORDENADAS} />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-tinta-secundaria">Tipo de pista</p>
        <SeletorDeOpcoes
          rotuloAcessivel="Tipo de pista"
          valorSelecionado={filtros.grupo}
          aoMudar={(grupo) => mudar({ grupo })}
          opcoes={[
            { valor: "todos", rotulo: "Todas" },
            { valor: "simples", rotulo: "Simples" },
            { valor: "duplicada", rotulo: "Duplicada" },
            { valor: "urbano", rotulo: "Urbana" },
          ]}
        />
        {filtros.grupo !== "todos" && <p className="text-xs text-tinta-suave">Só {ROTULOS_DOS_GRUPOS[filtros.grupo].toLowerCase()}.</p>}
      </div>

      <div className="space-y-2">
        <CaixaDeMarcar rotulo="Só acidentes com mortes" marcada={filtros.apenasFatais} aoMudar={(apenasFatais) => mudar({ apenasFatais })} />
        {filtros.modo === "calor" && (
          <CaixaDeMarcar
            rotulo="Dar mais peso aos acidentes com mortes"
            marcada={filtros.pesoPorMortos}
            aoMudar={(pesoPorMortos) => mudar({ pesoPorMortos })}
          />
        )}
      </div>

      <p className="border-t border-linha pt-4 text-sm text-tinta-secundaria" aria-live="polite">
        {carregando || totalDeAcidentes === undefined ? (
          "Carregando acidentes…"
        ) : (
          <>
            <span className="text-2xl font-bold text-tinta numeros-tabulares">{formatarNumero(totalDeAcidentes)}</span> acidentes no mapa
          </>
        )}
      </p>
    </div>
  );
}

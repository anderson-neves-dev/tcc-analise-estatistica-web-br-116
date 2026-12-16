import { useState } from "react";
import { useResultadosDasAnalises } from "../../ganchos/useDadosDaApi";
import type { DiferencaEmDiferencas } from "../../tipos/api";
import { formatarNumero, formatarRazaoComIntervalo } from "../../utilitarios/formatacao";
import { SeletorDeOpcoes } from "../comum/SeletorDeOpcoes";
import { GraficoDeIntervalos } from "../graficos/GraficoDeIntervalos";
import { PainelDoGrafico } from "../graficos/PainelDoGrafico";

/** "km 388.0–403.8" → "km 388 a 403,8" */
const formatarTrecho = (trecho: string) =>
  trecho.replace(/(\d+)\.0\b/g, "$1").replace(/(\d)\.(\d)/g, "$1,$2").replace("–", " a ");

export function CartaoAntesEDepois() {
  const [controle, setControle] = useState<"toda" | "proxima">("toda");
  const { data: resultados, isLoading, error, refetch } = useResultadosDasAnalises();
  const linhas: DiferencaEmDiferencas[] = (resultados?.diferenca_em_diferencas?.linhas ?? []).filter((linha) =>
    controle === "toda" ? linha.controle.startsWith("toda") : !linha.controle.startsWith("toda"),
  );

  return (
    <PainelDoGrafico
      titulo="O trecho melhorou depois de duplicado?"
      leitura="Para os três trechos duplicados dentro do período, compara a mudança antes e depois da obra com a mudança no restante da pista simples no mesmo intervalo (diferença em diferenças). Abaixo de 1, o trecho melhorou mais que o resto."
      periodoFixo
      carregando={isLoading}
      erro={error}
      aoTentarDeNovo={refetch}
      controles={
        <SeletorDeOpcoes
          rotuloAcessivel="Comparar com"
          valorSelecionado={controle}
          aoMudar={setControle}
          opcoes={[
            { valor: "toda", rotulo: "Toda a pista simples" },
            { valor: "proxima", rotulo: "Pista simples a até 100 km" },
          ]}
        />
      }
      alturaNoPainel={380}
      alturaAmpliada={520}
      grafico={(altura) => (
        <GraficoDeIntervalos
          altura={altura}
          itens={linhas.map((linha) => ({
            rotulo: `${formatarTrecho(linha.trecho)}, ${linha.medida}`,
            detalhe: `duplicado em ${linha.duplicado_em}`,
            razao: linha.razao_did,
            inferior: linha.ic95_inf,
            superior: linha.ic95_sup,
          }))}
        />
      )}
      observacao="Com o controle a até 100 km há menos dados, e os intervalos ficam mais largos."
      tabela={{
        linhas,
        colunas: [
          { titulo: "Trecho", valor: (l) => formatarTrecho(l.trecho) },
          { titulo: "Medida", valor: (l) => l.medida },
          { titulo: "Trecho antes → depois (por ano)", alinharADireita: true, valor: (l) => `${formatarNumero(l.trecho_antes_ano, 1)} → ${formatarNumero(l.trecho_depois_ano, 1)}` },
          { titulo: "Controle antes → depois", alinharADireita: true, valor: (l) => `${formatarNumero(l.controle_antes_ano, 1)} → ${formatarNumero(l.controle_depois_ano, 1)}` },
          { titulo: "Razão (IC 95%)", alinharADireita: true, valor: (l) => (l.razao_did === null ? "–" : formatarRazaoComIntervalo(l.razao_did, l.ic95_inf!, l.ic95_sup!)) },
        ],
      }}
    />
  );
}

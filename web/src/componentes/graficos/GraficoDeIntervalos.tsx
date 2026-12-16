import { useLarguraDoElemento } from "../../ganchos/useLarguraDoElemento";
import { descreverRazao, formatarNumero, formatarRazaoComIntervalo } from "../../utilitarios/formatacao";
import { COR_DA_GRADE, COR_DE_DESTAQUE, COR_DO_EIXO, COR_DO_TEXTO_DO_EIXO } from "./estiloDosGraficos";

export interface ItemDoIntervalo {
  rotulo: string;
  detalhe?: string;
  razao: number | null;
  inferior: number | null;
  superior: number | null;
}

interface PropriedadesDoGrafico {
  itens: ItemDoIntervalo[];
  altura: number;
}

const MARGEM_LATERAL = 12;
const MARCAS_POSSIVEIS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8];
const DISTANCIA_MINIMA_ENTRE_MARCAS = 30;

const temIntervalo = (item: ItemDoIntervalo) => item.razao !== null && item.inferior !== null && item.superior !== null;
const ehSignificativo = (item: ItemDoIntervalo) => temIntervalo(item) && (item.superior! < 1 || item.inferior! > 1);

/**
 * Gráfico de intervalos (forest plot): um ponto para a razão e um traço para o intervalo de confiança de 95%.
 * A linha tracejada marca 1, onde não há diferença. Escala logarítmica: 0,5 e 2 ficam à mesma distância do 1.
 * Ponto cheio = diferença significativa (o intervalo não cruza o 1); ponto vazado = não significativa.
 */
export function GraficoDeIntervalos({ itens, altura }: PropriedadesDoGrafico) {
  const { referencia, largura } = useLarguraDoElemento<HTMLDivElement>();
  const validos = itens.filter(temIntervalo);

  const minimo = Math.min(0.5, ...validos.map((item) => item.inferior! * 0.9));
  const maximo = Math.max(1.5, ...validos.map((item) => item.superior! * 1.1));
  const larguraUtil = Math.max(largura - 2 * MARGEM_LATERAL, 1);
  const posicaoX = (valor: number) =>
    MARGEM_LATERAL + ((Math.log(valor) - Math.log(minimo)) / (Math.log(maximo) - Math.log(minimo))) * larguraUtil;

  // Só as marcas que cabem sem encostar umas nas outras; o 1 sempre aparece.
  const marcas: number[] = [];
  for (const marca of MARCAS_POSSIVEIS.filter((m) => m >= minimo && m <= maximo)) {
    const anterior = marcas[marcas.length - 1];
    if (anterior === undefined || posicaoX(marca) - posicaoX(anterior) >= DISTANCIA_MINIMA_ENTRE_MARCAS) marcas.push(marca);
    else if (marca === 1) marcas[marcas.length - 1] = 1;
  }

  const alturaDaLinha = Math.min(96, Math.max(58, (altura - 48) / Math.max(itens.length, 1)));
  const centro = alturaDaLinha / 2;

  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4">
      {itens.map((item) => {
        const significativo = ehSignificativo(item);
        return (
          <div key={`${item.rotulo}-${item.detalhe}`} className="contents">
            <div className="flex flex-col justify-center border-b border-linha/70 py-1.5 text-sm" style={{ minHeight: alturaDaLinha }}>
              <span className="font-semibold leading-snug text-tinta">{item.rotulo}</span>
              {item.detalhe && <span className="text-xs leading-snug text-tinta-suave">{item.detalhe}</span>}
              {temIntervalo(item) ? (
                <span className="mt-0.5 text-xs leading-snug text-tinta-secundaria numeros-tabulares">
                  <span className="font-semibold text-tinta">{formatarRazaoComIntervalo(item.razao!, item.inferior!, item.superior!)}</span>
                  {", "}
                  {descreverRazao(item.razao!)}
                  {significativo ? "" : ", não significativo"}
                </span>
              ) : (
                <span className="mt-0.5 text-xs text-tinta-suave">sem dados suficientes</span>
              )}
            </div>
            <div className="border-b border-linha/70" style={{ height: alturaDaLinha }}>
              {largura > 0 && (
                <svg width={largura} height={alturaDaLinha} role="img" aria-label={item.rotulo}>
                  {marcas.map((marca) => (
                    <line key={marca} x1={posicaoX(marca)} x2={posicaoX(marca)} y1={0} y2={alturaDaLinha} stroke={COR_DA_GRADE} />
                  ))}
                  <line x1={posicaoX(1)} x2={posicaoX(1)} y1={0} y2={alturaDaLinha} stroke={COR_DO_EIXO} strokeWidth={1.5} strokeDasharray="5 4" />
                  {temIntervalo(item) && (
                    <g>
                      <title>{`${item.rotulo}: ${formatarRazaoComIntervalo(item.razao!, item.inferior!, item.superior!)}`}</title>
                      <line x1={posicaoX(item.inferior!)} x2={posicaoX(item.superior!)} y1={centro} y2={centro} stroke={COR_DE_DESTAQUE} strokeWidth={2} />
                      {[item.inferior!, item.superior!].map((extremo) => (
                        <line key={extremo} x1={posicaoX(extremo)} x2={posicaoX(extremo)} y1={centro - 6} y2={centro + 6} stroke={COR_DE_DESTAQUE} strokeWidth={2} />
                      ))}
                      <circle
                        cx={posicaoX(item.razao!)}
                        cy={centro}
                        r={6.5}
                        fill={significativo ? COR_DE_DESTAQUE : "#fcfcfb"}
                        stroke={COR_DE_DESTAQUE}
                        strokeWidth={2}
                      />
                    </g>
                  )}
                </svg>
              )}
            </div>
          </div>
        );
      })}

      {/* Eixo horizontal, alinhado à coluna do gráfico */}
      <div />
      <div ref={referencia}>
        {largura > 0 && (
          <svg width={largura} height={20} aria-hidden="true">
            {marcas.map((marca) => (
              <text key={marca} x={posicaoX(marca)} y={15} textAnchor="middle" fontSize={12} fill={COR_DO_TEXTO_DO_EIXO}>
                {formatarNumero(marca, marca % 1 === 0 ? 0 : marca === 0.25 || marca === 0.75 ? 2 : 1)}
              </text>
            ))}
          </svg>
        )}
        <div className="flex justify-between text-xs text-tinta-suave">
          <span>← menor na duplicada</span>
          <span>maior na duplicada →</span>
        </div>
      </div>
    </div>
  );
}

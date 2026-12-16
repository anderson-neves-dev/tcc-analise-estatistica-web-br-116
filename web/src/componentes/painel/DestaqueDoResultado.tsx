import { useResultadosDasAnalises } from "../../ganchos/useDadosDaApi";
import { CORES_DOS_GRUPOS } from "../../constantes/grupos";
import { descreverRazao, formatarNumero } from "../../utilitarios/formatacao";
import { Carregando } from "../comum/EstadoDaConsulta";

// O achado principal, escrito como frase, com uma placa verde de rodovia comparando os dois tipos de pista.
export function DestaqueDoResultado() {
  const { data: resultados, isLoading } = useResultadosDasAnalises();
  const original = resultados?.robustez?.linhas.find((linha) => linha.cenario.startsWith("Original"));

  if (isLoading) return <Carregando altura={180} />;
  if (!original) return null;

  const significativo = original.ic95_sup < 1 || original.ic95_inf > 1;
  const menor = original.razao_mortos_por_acidente < 1;

  return (
    <section className="grid gap-8 border-b border-linha pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center">
      <div>
        <p className="text-3xl font-bold leading-tight tracking-tight text-tinta sm:text-4xl lg:text-[2.75rem]">
          Na pista duplicada, cada acidente mata {descreverRazao(original.razao_mortos_por_acidente)} que na pista simples.
        </p>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-tinta-secundaria">
          Entre 2018 e 2025, foram {formatarNumero(original.mortos_100_duplicada, 1)} mortos a cada 100 acidentes na pista
          duplicada e {formatarNumero(original.mortos_100_simples, 1)} na pista simples.{" "}
          {significativo
            ? `A diferença é estatisticamente significativa: o intervalo de confiança de 95% da razão vai de ${formatarNumero(original.ic95_inf, 2)} a ${formatarNumero(original.ic95_sup, 2)}, todo ${menor ? "abaixo" : "acima"} de 1.`
            : `O intervalo de confiança de 95% da razão vai de ${formatarNumero(original.ic95_inf, 2)} a ${formatarNumero(original.ic95_sup, 2)} e inclui o 1, então a diferença não é estatisticamente significativa.`}
        </p>
      </div>

      <figure aria-label="Mortos a cada 100 acidentes, 2018 a 2025" className="rounded-xl bg-placa p-2 shadow-sm">
        <div className="rounded-lg border-2 border-white/90 px-5 py-4 text-white">
          <figcaption className="text-sm font-semibold text-white/80">Mortos a cada 100 acidentes, 2018–2025</figcaption>
          <dl className="mt-3 space-y-2">
            {[
              { grupo: "simples" as const, rotulo: "Pista simples", valor: original.mortos_100_simples },
              { grupo: "duplicada" as const, rotulo: "Pista duplicada", valor: original.mortos_100_duplicada },
            ].map((linha) => (
              <div key={linha.grupo} className="flex items-baseline justify-between gap-4">
                <dt className="flex items-center gap-2.5 text-xl font-bold">
                  <span aria-hidden="true" className="inline-block size-3.5 rounded-sm ring-2 ring-white" style={{ background: CORES_DOS_GRUPOS[linha.grupo] }} />
                  {linha.rotulo}
                </dt>
                <dd className="text-4xl font-extrabold numeros-tabulares">{formatarNumero(linha.valor, 1)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </figure>
    </section>
  );
}

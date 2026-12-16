import { ExternalLink } from "lucide-react";
import { INFORMACOES_DO_PROJETO as projeto } from "../dados/informacoesDoProjeto";
import { FONTES_DE_DADOS } from "../dados/fontesDeDados";
import { useResumoDaBase } from "../ganchos/useDadosDaApi";
import { formatarData, formatarNumero } from "../utilitarios/formatacao";
import { CabecalhoDaPagina } from "../componentes/layout/CabecalhoDaPagina";
import { ContainerDaPagina } from "../componentes/layout/ContainerDaPagina";
import { TituloDeSecao } from "../componentes/layout/TituloDeSecao";

const LIMITACOES = [
  "Os resultados mostram associação, não causa: os trechos duplicados e os de pista simples diferem também em tráfego, relevo, cidades próximas e fiscalização.",
  "A normalização pelo tráfego só é possível no trecho que tinha pedágio (km 430 a 950), porque só ali há contagem de veículos.",
  "A PRF só registra coordenadas a partir de 2017, e a lista de tipos e causas de acidente mudou nesse ano. Por isso as comparações usam 2018 a 2025.",
  "O cadastro oficial do DNIT atrasa em relação às obras. A data de duplicação do km 465 a 494 é aproximada e foi conferida em imagens de satélite; os testes de robustez repetem a análise sem esse trecho.",
  "Registros com km impossível ou incompatível com o município ficaram de fora, sem correção. A página Como foi feito mostra quantos e por quê.",
];

function LinhaDeInformacao({ rotulo, valor }: { rotulo: string; valor: string }) {
  if (!valor) return null;
  return (
    <div className="grid gap-1 border-t border-linha py-2.5 sm:grid-cols-[12rem_1fr]">
      <dt className="text-sm font-semibold text-tinta-secundaria">{rotulo}</dt>
      <dd className="text-tinta">{valor}</dd>
    </div>
  );
}

export function PaginaSobre() {
  const { data: resumo } = useResumoDaBase();
  const contatos = [
    projeto.email && { rotulo: "E-mail", endereco: `mailto:${projeto.email}`, texto: projeto.email },
    projeto.linkedin && { rotulo: "LinkedIn", endereco: projeto.linkedin, texto: projeto.linkedin },
    projeto.repositorio && { rotulo: "Código do projeto", endereco: projeto.repositorio, texto: projeto.repositorio },
  ].filter(Boolean) as { rotulo: string; endereco: string; texto: string }[];

  return (
    <ContainerDaPagina largura="estreita">
      <CabecalhoDaPagina
        titulo="Sobre o projeto"
        descricao="Este site faz parte de uma pesquisa de Trabalho de Conclusão de Curso. Ele mostra, com dados públicos, como os acidentes na BR-116 na Bahia se comportam em trechos de pista simples e de pista duplicada."
      />

      <div className="space-y-4 text-lg leading-relaxed text-tinta">
        <p>
          A BR-116 é a maior rodovia federal do país, e na Bahia boa parte dela ainda é de pista simples: os dois sentidos
          dividem a mesma pista, separados só pela faixa amarela. A pergunta da pesquisa é se os trechos duplicados, com uma
          pista para cada sentido, têm acidentes diferentes, menos numerosos ou menos graves.
        </p>
        <p>
          Para responder, os acidentes registrados pela Polícia Rodoviária Federal foram cruzados com o cadastro da rodovia do
          DNIT e com a contagem de veículos das praças de pedágio da ANTT. Os dados, os scripts e os resultados ficam
          abertos, para que qualquer pessoa possa conferir.
        </p>
        {resumo && (
          <p className="text-base text-tinta-secundaria">
            A base deste site vai de {formatarData(resumo.inicio)} a {formatarData(resumo.fim)}, com{" "}
            {formatarNumero(resumo.acidentes)} acidentes e {formatarNumero(resumo.mortos)} mortes registrados na BR-116 na Bahia.
          </p>
        )}
      </div>

      <TituloDeSecao titulo="Quem fez" />
      <dl className="border-b border-linha">
        <LinhaDeInformacao rotulo="Trabalho" valor={projeto.titulo} />
        <LinhaDeInformacao rotulo="Autor" valor={projeto.autor} />
        <LinhaDeInformacao rotulo="Orientação" valor={projeto.orientador} />
        <LinhaDeInformacao rotulo="Coorientação" valor={projeto.coorientador} />
        <LinhaDeInformacao rotulo="Curso" valor={projeto.curso} />
        <LinhaDeInformacao rotulo="Instituição" valor={`${projeto.instituicao}${projeto.campus ? `, campus ${projeto.campus}` : ""}`} />
        <LinhaDeInformacao rotulo="Ano" valor={String(projeto.ano)} />
      </dl>
      {contatos.length > 0 && (
        <ul className="mt-4 space-y-1">
          {contatos.map((contato) => (
            <li key={contato.rotulo}>
              <span className="text-sm text-tinta-secundaria">{contato.rotulo}: </span>
              <a href={contato.endereco} target="_blank" rel="noreferrer" className="font-semibold text-placa hover:underline">
                {contato.texto}
              </a>
            </li>
          ))}
        </ul>
      )}

      <TituloDeSecao titulo="Limitações" descricao="O que os dados permitem e o que não permitem afirmar." />
      <ul className="space-y-3">
        {LIMITACOES.map((limitacao) => (
          <li key={limitacao} className="flex gap-3 leading-relaxed text-tinta">
            <span aria-hidden="true" className="mt-3 h-0.5 w-3 shrink-0 bg-faixa" />
            {limitacao}
          </li>
        ))}
      </ul>

      <TituloDeSecao titulo="Fontes dos dados" />
      <ul className="space-y-2">
        {FONTES_DE_DADOS.flatMap((fonte) => fonte.links).map((link) => (
          <li key={link.endereco}>
            <a href={link.endereco} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-placa hover:underline">
              {link.rotulo}
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>

      <TituloDeSecao titulo="Como citar" />
      <p className="rounded-md border border-linha bg-superficie p-4 leading-relaxed text-tinta">
        {projeto.referenciaDoAutor}. <strong>{projeto.titulo}</strong>. {projeto.ano}. Trabalho de Conclusão de Curso (
        {projeto.curso}) – {projeto.instituicao}, {projeto.ano}.
      </p>
    </ContainerDaPagina>
  );
}

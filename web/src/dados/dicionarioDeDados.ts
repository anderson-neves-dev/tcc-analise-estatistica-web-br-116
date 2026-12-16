// O que é cada campo das bases brutas. Os exemplos são ilustrativos, no formato em que o valor aparece.
import type { IdentificadorDaFonte } from "./fontesDeDados";

export interface CampoDoDicionario {
  nome: string;
  tipo: "texto" | "inteiro" | "decimal" | "data" | "hora" | "geometria";
  descricao: string;
  exemplo: string;
  observacao?: string;
  /** true se o campo é usado nas análises do trabalho. */
  usadoNoTrabalho: boolean;
}

export const DICIONARIO_DE_DADOS: Record<IdentificadorDaFonte, CampoDoDicionario[]> = {
  prf: [
    {
      nome: "id",
      tipo: "inteiro",
      descricao: "Número do registro do acidente na PRF.",
      exemplo: "184744",
      observacao: "O sistema antigo e o novo reaproveitaram números: o mesmo id pode aparecer em anos diferentes para acidentes diferentes. Por isso a chave usada é id + ano.",
      usadoNoTrabalho: true,
    },
    {
      nome: "data_inversa",
      tipo: "data",
      descricao: "Data do acidente.",
      exemplo: "2019-03-15",
      observacao: "DD/MM/AAAA até 2011, AAAA-MM-DD de 2012 a 2015, DD/MM/AA em 2016 e AAAA-MM-DD depois.",
      usadoNoTrabalho: true,
    },
    { nome: "dia_semana", tipo: "texto", descricao: "Dia da semana do acidente.", exemplo: "sexta-feira", observacao: "A escrita varia entre os anos (maiúsculas, acentos).", usadoNoTrabalho: false },
    { nome: "horario", tipo: "hora", descricao: "Hora do acidente.", exemplo: "18:40:00", usadoNoTrabalho: false },
    { nome: "uf", tipo: "texto", descricao: "Sigla do estado.", exemplo: "BA", usadoNoTrabalho: true },
    { nome: "br", tipo: "inteiro", descricao: "Número da rodovia federal.", exemplo: "116", usadoNoTrabalho: true },
    {
      nome: "km",
      tipo: "decimal",
      descricao: "Quilômetro da rodovia onde o acidente aconteceu.",
      exemplo: "493,6",
      observacao: "Ponto decimal até 2015 e vírgula a partir de 2016. Em Vitória da Conquista, o anel viário aparece com km local (0 a 20).",
      usadoNoTrabalho: true,
    },
    { nome: "municipio", tipo: "texto", descricao: "Município do acidente.", exemplo: "FEIRA DE SANTANA", usadoNoTrabalho: true },
    {
      nome: "causa_acidente",
      tipo: "texto",
      descricao: "Causa principal apontada pelo policial.",
      exemplo: "Velocidade Incompatível",
      observacao: "A lista de causas mudou em 2017; antes e depois não são comparáveis.",
      usadoNoTrabalho: false,
    },
    {
      nome: "tipo_acidente",
      tipo: "texto",
      descricao: "Tipo do acidente.",
      exemplo: "Colisão frontal",
      observacao: "A lista de tipos também mudou em 2017. As análises usam 2018 em diante.",
      usadoNoTrabalho: true,
    },
    {
      nome: "classificacao_acidente",
      tipo: "texto",
      descricao: "Gravidade: sem vítimas, com vítimas feridas ou com vítimas fatais.",
      exemplo: "Com Vítimas Fatais",
      usadoNoTrabalho: false,
    },
    { nome: "fase_dia", tipo: "texto", descricao: "Período do dia: amanhecer, pleno dia, anoitecer ou plena noite.", exemplo: "Plena Noite", usadoNoTrabalho: false },
    { nome: "sentido_via", tipo: "texto", descricao: "Sentido em relação à quilometragem: crescente ou decrescente.", exemplo: "Crescente", usadoNoTrabalho: false },
    {
      nome: "condicao_metereologica",
      tipo: "texto",
      descricao: "Condição do tempo na hora do acidente.",
      exemplo: "Céu Claro",
      observacao: "O nome da coluna tem um erro de digitação da própria PRF (metereologica).",
      usadoNoTrabalho: false,
    },
    {
      nome: "tipo_pista",
      tipo: "texto",
      descricao: "Tipo de pista anotado pelo policial: simples, dupla ou múltipla.",
      exemplo: "Dupla",
      observacao: "Não decide o grupo do acidente; serve para conferir a classificação oficial dos trechos.",
      usadoNoTrabalho: true,
    },
    {
      nome: "tracado_via",
      tipo: "texto",
      descricao: "Traçado da via no local: reta, curva, aclive, declive, ponte...",
      exemplo: "Reta",
      observacao: "Nos anos mais recentes pode trazer mais de um valor no mesmo registro.",
      usadoNoTrabalho: false,
    },
    {
      nome: "uso_solo",
      tipo: "texto",
      descricao: "Se o local é área urbana.",
      exemplo: "Não",
      observacao: "Até 2016 vem como Urbano ou Rural. A partir de 2017, Sim (urbano) ou Não.",
      usadoNoTrabalho: false,
    },
    { nome: "pessoas", tipo: "inteiro", descricao: "Total de pessoas envolvidas.", exemplo: "3", usadoNoTrabalho: false },
    { nome: "mortos", tipo: "inteiro", descricao: "Pessoas que morreram no acidente.", exemplo: "1", usadoNoTrabalho: true },
    { nome: "feridos_leves", tipo: "inteiro", descricao: "Pessoas com ferimentos leves.", exemplo: "2", usadoNoTrabalho: true },
    { nome: "feridos_graves", tipo: "inteiro", descricao: "Pessoas com ferimentos graves.", exemplo: "0", usadoNoTrabalho: true },
    { nome: "ilesos", tipo: "inteiro", descricao: "Pessoas que saíram sem ferimentos.", exemplo: "1", usadoNoTrabalho: false },
    { nome: "ignorados", tipo: "inteiro", descricao: "Pessoas cujo estado não foi informado.", exemplo: "0", usadoNoTrabalho: false },
    { nome: "feridos", tipo: "inteiro", descricao: "Soma de feridos leves e graves.", exemplo: "2", usadoNoTrabalho: false },
    { nome: "veiculos", tipo: "inteiro", descricao: "Quantidade de veículos envolvidos.", exemplo: "2", usadoNoTrabalho: false },
    {
      nome: "latitude",
      tipo: "decimal",
      descricao: "Latitude do local do acidente.",
      exemplo: "-12,578774",
      observacao: "Só existe a partir de 2017. Alguns pontos caem fora da rodovia.",
      usadoNoTrabalho: true,
    },
    { nome: "longitude", tipo: "decimal", descricao: "Longitude do local do acidente.", exemplo: "-39,510451", observacao: "Só existe a partir de 2017.", usadoNoTrabalho: true },
    { nome: "regional", tipo: "texto", descricao: "Superintendência regional da PRF responsável.", exemplo: "SPRF-BA", observacao: "Pode não existir nos arquivos mais antigos.", usadoNoTrabalho: false },
    { nome: "delegacia", tipo: "texto", descricao: "Delegacia da PRF responsável.", exemplo: "DEL01-BA", observacao: "Pode não existir nos arquivos mais antigos.", usadoNoTrabalho: false },
    { nome: "uop", tipo: "texto", descricao: "Unidade operacional (posto) da PRF responsável.", exemplo: "UOP01-DEL01-BA", observacao: "Pode não existir nos arquivos mais antigos.", usadoNoTrabalho: false },
  ],

  snv: [
    { nome: "vl_br", tipo: "inteiro", descricao: "Número da rodovia federal.", exemplo: "116", usadoNoTrabalho: true },
    { nome: "sg_uf", tipo: "texto", descricao: "Sigla do estado.", exemplo: "BA", usadoNoTrabalho: true },
    { nome: "vl_km_inic", tipo: "decimal", descricao: "Quilômetro em que o segmento começa.", exemplo: "465,2", observacao: "A quilometragem do SNV difere da usada pela PRF em cerca de 4 km em alguns trechos; os limites dos trechos seguem o km da PRF.", usadoNoTrabalho: true },
    { nome: "vl_km_fina", tipo: "decimal", descricao: "Quilômetro em que o segmento termina.", exemplo: "482,9", usadoNoTrabalho: true },
    { nome: "vl_extensa", tipo: "decimal", descricao: "Extensão do segmento, em km.", exemplo: "17,7", usadoNoTrabalho: true },
    {
      nome: "ds_sup_fed",
      tipo: "texto",
      descricao: "Situação da superfície do segmento na malha federal.",
      exemplo: "DUP",
      observacao: "DUP = duplicada; PAV = pavimentada de pista simples; EOD = em obras de duplicação; PLA = planejada; IMP = implantada, sem pavimento.",
      usadoNoTrabalho: true,
    },
    {
      nome: "ds_superfi",
      tipo: "texto",
      descricao: "Superfície do segmento (campo mais antigo).",
      exemplo: "PAV",
      observacao: "Não foi usado: nas versões de 2022 em diante continua PAV onde ds_sup_fed já marca DUP.",
      usadoNoTrabalho: false,
    },
    {
      nome: "sg_tipo_tr",
      tipo: "texto",
      descricao: "Tipo de trecho.",
      exemplo: "B",
      observacao: "B é o eixo principal da rodovia. Os outros valores são acessos, contornos e variantes, que não entram na soma da extensão.",
      usadoNoTrabalho: true,
    },
    { nome: "ds_local_i", tipo: "texto", descricao: "Descrição do ponto onde o segmento começa.", exemplo: "ENTR BR-324", usadoNoTrabalho: false },
    { nome: "ds_local_f", tipo: "texto", descricao: "Descrição do ponto onde o segmento termina.", exemplo: "PONTE RIO PARAGUAÇU", usadoNoTrabalho: false },
    { nome: "geometry", tipo: "geometria", descricao: "Desenho do segmento (linha), em coordenadas SIRGAS 2000.", exemplo: "MULTILINESTRING ((-39,41 -12,53, ...))", usadoNoTrabalho: true },
  ],

  antt: [
    { nome: "concessionaria", tipo: "texto", descricao: "Empresa que administra a rodovia.", exemplo: "VIABAHIA", observacao: "Só as linhas da ViaBahia foram guardadas.", usadoNoTrabalho: true },
    { nome: "mes_ano", tipo: "data", descricao: "Mês de referência da contagem.", exemplo: "jan-18", observacao: "O formato varia entre os arquivos (jan-18, 01/2018 ou data completa).", usadoNoTrabalho: true },
    { nome: "sentido", tipo: "texto", descricao: "Sentido do tráfego na praça.", exemplo: "Crescente", usadoNoTrabalho: false },
    {
      nome: "praca",
      tipo: "texto",
      descricao: "Praça de pedágio.",
      exemplo: "Praça 3",
      observacao: "O arquivo não traz o km da praça; ele foi tirado da página da ANTT e anotado em pracas_viabahia.csv.",
      usadoNoTrabalho: true,
    },
    { nome: "tipo_cobranca", tipo: "texto", descricao: "Forma de cobrança (manual, automática...).", exemplo: "Manual", observacao: "Em arquivos antigos aparece como tipo_de_cobranca.", usadoNoTrabalho: false },
    { nome: "categoria_eixo", tipo: "inteiro", descricao: "Categoria tarifária do veículo, ligada ao número de eixos.", exemplo: "1", observacao: "Em arquivos antigos aparece como categoria.", usadoNoTrabalho: false },
    { nome: "tipo_de_veiculo", tipo: "texto", descricao: "Tipo de veículo: passeio, comercial ou moto.", exemplo: "Passeio", usadoNoTrabalho: false },
    {
      nome: "volume_total",
      tipo: "inteiro",
      descricao: "Quantidade de veículos que passaram na praça no mês.",
      exemplo: "152340",
      observacao: "Somado por praça e mês e dividido pelos dias do mês, vira veículos por dia (VMD).",
      usadoNoTrabalho: true,
    },
  ],
};

// Rotas da API. Todas são GET e somente leitura.
// Os parâmetros são validados com zod e passados ao banco como parâmetros ($1, $2...),
// nunca colados no texto do SQL, o que impede injeção de SQL.
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { consultar, pool, CACHE_TTL_SEGUNDOS } from "./db.js";

const ano = z.coerce.number().int().min(2007).max(2030);
const grupo = z.enum(["simples", "duplicada", "urbano"]);
const periodo = z
  .object({ ano_ini: ano.default(2018), ano_fim: ano.default(2025) })
  .refine((p) => p.ano_ini <= p.ano_fim, { message: "ano_ini deve ser menor ou igual a ano_fim" });

const JOINS = `
  FROM dw.fato_acidente f
  JOIN dw.dim_tempo t          USING (data_key)
  JOIN dw.dim_trecho tr        USING (id_trecho)
  JOIN dw.dim_tipo_acidente ta USING (id_tipo)`;

export async function rotas(app: FastifyInstance) {
  // Avisa navegadores e proxies que a resposta pode ser reaproveitada.
  app.addHook("onSend", async (req, reply, payload) => {
    if (reply.statusCode === 200 && req.url !== "/api/health") {
      reply.header("Cache-Control", `public, max-age=${CACHE_TTL_SEGUNDOS}`);
    }
    return payload;
  });

  // Situação da API e do banco
  app.get("/health", async () => {
    await pool.query("SELECT 1");
    return { status: "ok" };
  });

  // Indicadores por ano e grupo (simples, duplicada, urbano)
  app.get("/indicadores", async (req) => {
    const q = periodo.and(z.object({ grupo: grupo.optional() })).parse(req.query);
    const dados = await consultar(
      `indicadores:${JSON.stringify(q)}`,
      `SELECT * FROM dw.vw_indicadores_grupo_ano
       WHERE ano BETWEEN $1 AND $2 AND ($3::text IS NULL OR grupo = $3)
       ORDER BY ano, grupo`,
      [q.ano_ini, q.ano_fim, q.grupo ?? null],
    );
    return { filtros: q, dados };
  });

  // Pontos dos acidentes de um ano, em GeoJSON, para o mapa
  app.get("/acidentes", async (req) => {
    const q = z
      .object({
        ano,
        grupo: grupo.optional(),
        apenas_fatais: z.enum(["true", "false"]).default("false"),
      })
      .parse(req.query);
    const [linha] = await consultar<{ geojson: unknown }>(
      `acidentes:${JSON.stringify(q)}`,
      `SELECT jsonb_build_object(
         'type', 'FeatureCollection',
         'features', coalesce(jsonb_agg(jsonb_build_object(
           'type', 'Feature',
           'geometry', ST_AsGeoJSON(f.geom, 5, 0)::jsonb,
           'properties', jsonb_build_object(
             'id', f.id_acidente, 'data', t.data, 'km', f.km, 'grupo', tr.grupo,
             'tipo', ta.descricao, 'mortos', f.mortos, 'feridos_graves', f.feridos_graves)
         )), '[]'::jsonb)) AS geojson
       ${JOINS}
       WHERE f.geom IS NOT NULL AND t.ano = $1
         AND ($2::text IS NULL OR tr.grupo = $2)
         AND (NOT $3::boolean OR f.mortos > 0)`,
      [q.ano, q.grupo ?? null, q.apenas_fatais === "true"],
    );
    return linha.geojson;
  });

  // Linha da rodovia (versão mais recente do SNV), em GeoJSON, para desenhar o mapa
  app.get("/rodovia", async () => {
    const [linha] = await consultar<{ geojson: unknown }>(
      "rodovia",
      `WITH v AS (SELECT max(versao_snv) AS versao FROM dw.snv_segmento)
       SELECT jsonb_build_object(
         'type', 'FeatureCollection',
         'versao_snv', (SELECT versao FROM v),
         'features', coalesce(jsonb_agg(jsonb_build_object(
           'type', 'Feature',
           'geometry', ST_AsGeoJSON(ST_Simplify(s.geom, 0.0005), 5, 0)::jsonb,
           'properties', jsonb_build_object('km_ini', s.km_ini, 'km_fim', s.km_fim,
                                            'superficie_snv', s.ds_sup_fed, 'grupo', tr.grupo)
         )), '[]'::jsonb)) AS geojson
       FROM dw.snv_segmento s
       -- grupo pela classificação do trabalho (válida hoje), pelo km do meio do segmento
       LEFT JOIN LATERAL (
         SELECT grupo FROM dw.dim_trecho t
         WHERE current_date BETWEEN t.valido_de AND t.valido_ate
           AND (s.km_ini + s.km_fim) / 2 >= t.km_ini AND (s.km_ini + s.km_fim) / 2 < t.km_fim
         LIMIT 1
       ) tr ON true
       WHERE s.versao_snv = (SELECT versao FROM v) AND s.eixo_principal IS NOT FALSE`,
    );
    return linha.geojson;
  });

  // Classificação oficial dos trechos (simples, duplicada, urbano) válida numa data
  app.get("/trechos", async (req) => {
    const q = z
      .object({ data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use AAAA-MM-DD").optional() })
      .parse(req.query);
    const data = q.data ?? new Date().toISOString().slice(0, 10);
    const dados = await consultar(
      `trechos:${data}`,
      `SELECT id_trecho, km_ini, km_fim, grupo, valido_de, valido_ate, data_aproximada, fonte
       FROM dw.dim_trecho WHERE $1::date BETWEEN valido_de AND valido_ate ORDER BY km_ini`,
      [data],
    );
    return { data, dados };
  });

  // Quilômetros mais críticos
  const ORDEM = { mortos: "mortos DESC, acidentes DESC", acidentes: "acidentes DESC, mortos DESC" } as const;
  app.get("/ranking-km", async (req) => {
    const q = periodo
      .and(
        z.object({
          limite: z.coerce.number().int().min(1).max(50).default(10),
          ordem: z.enum(["mortos", "acidentes"]).default("mortos"),
        }),
      )
      .parse(req.query);
    // "ordem" vem de uma lista fechada (enum), por isso pode entrar no texto do SQL com segurança.
    const dados = await consultar(
      `ranking:${JSON.stringify(q)}`,
      `SELECT floor(f.km)::int AS km, count(*) AS acidentes, sum(f.mortos) AS mortos,
              mode() WITHIN GROUP (ORDER BY tr.grupo) AS grupo,
              mode() WITHIN GROUP (ORDER BY l.municipio) AS municipio
       ${JOINS}
       JOIN dw.dim_local l USING (id_local)
       WHERE t.ano BETWEEN $1 AND $2
       GROUP BY 1
       ORDER BY ${ORDEM[q.ordem]}
       LIMIT $3`,
      [q.ano_ini, q.ano_fim, q.limite],
    );
    return { filtros: q, dados };
  });

  // Letalidade de cada tipo de acidente e sua participação na pista duplicada e na simples
  app.get("/tipos-acidente", async (req) => {
    const q = periodo
      .and(z.object({ minimo: z.coerce.number().int().min(1).max(1000).default(30) }))
      .parse(req.query);
    const dados = await consultar(
      `tipos:${JSON.stringify(q)}`,
      `SELECT ta.descricao AS tipo, count(*) AS acidentes, sum(f.mortos) AS mortos,
              round(100.0 * sum(f.mortos) / count(*), 1) AS mortos_por_100_acidentes,
              round(100.0 * count(*) FILTER (WHERE tr.grupo = 'duplicada')
                    / nullif(sum(count(*) FILTER (WHERE tr.grupo = 'duplicada')) OVER (), 0), 1) AS pct_na_duplicada,
              round(100.0 * count(*) FILTER (WHERE tr.grupo = 'simples')
                    / nullif(sum(count(*) FILTER (WHERE tr.grupo = 'simples')) OVER (), 0), 1) AS pct_na_simples
       ${JOINS}
       WHERE t.ano BETWEEN $1 AND $2
       GROUP BY ta.descricao
       HAVING count(*) >= $3
       ORDER BY mortos_por_100_acidentes DESC`,
      [q.ano_ini, q.ano_fim, q.minimo],
    );
    return { filtros: q, dados };
  });

  // Pontos compactos para o mapa de calor: [latitude, longitude, mortos, grupo, id, ano]
  app.get("/pontos-mapa", async (req) => {
    const q = periodo
      .and(z.object({ grupo: grupo.optional(), apenas_fatais: z.enum(["true", "false"]).default("false") }))
      .parse(req.query);
    const [linha] = await consultar<{ total: number; pontos: unknown[] }>(
      `pontos:${JSON.stringify(q)}`,
      `SELECT count(*) AS total,
              coalesce(json_agg(json_build_array(
                round(ST_Y(f.geom)::numeric, 5), round(ST_X(f.geom)::numeric, 5),
                f.mortos, tr.grupo, f.id_acidente, f.ano)), '[]'::json) AS pontos
       FROM dw.fato_acidente f
       JOIN dw.dim_tempo t   USING (data_key)
       JOIN dw.dim_trecho tr USING (id_trecho)
       WHERE f.geom IS NOT NULL AND t.ano BETWEEN $1 AND $2
         AND ($3::text IS NULL OR tr.grupo = $3)
         AND (NOT $4::boolean OR f.mortos > 0)`,
      [q.ano_ini, q.ano_fim, q.grupo ?? null, q.apenas_fatais === "true"],
    );
    return { filtros: q, campos: ["latitude", "longitude", "mortos", "grupo", "id", "ano"], ...linha };
  });

  // Detalhe de um acidente (usado ao clicar num ponto do mapa)
  app.get("/acidente", async (req, reply) => {
    const q = z.object({ id: z.coerce.number().int().positive(), ano }).parse(req.query);
    const [acidente] = await consultar(
      `acidente:${q.id}:${q.ano}`,
      `SELECT f.id_acidente AS id, t.data, f.horario, f.km, l.municipio, tr.grupo, f.id_trecho,
              ta.descricao AS tipo, ca.descricao AS causa, c.fase_dia, c.condicao_meteorologica,
              f.mortos, f.feridos_graves, f.feridos_leves, f.veiculos
       ${JOINS}
       JOIN dw.dim_local l     USING (id_local)
       JOIN dw.dim_causa ca    USING (id_causa)
       JOIN dw.dim_condicao c  USING (id_condicao)
       WHERE f.id_acidente = $1 AND f.ano = $2`,
      [q.id, q.ano],
    );
    if (!acidente) return reply.status(404).send({ erro: "Acidente não encontrado" });
    return acidente;
  });

  // Resultados das análises estatísticas (gerados pelos scripts do ETL e guardados no banco)
  app.get("/resultados", async () => {
    const linhas = await consultar<{ nome: string; arquivo: string; atualizado_em: string; linhas: unknown[] }>(
      "resultados",
      `SELECT nome, arquivo, atualizado_em, linhas FROM dw.resultado_analise ORDER BY nome`,
    );
    return Object.fromEntries(linhas.map((r) => [r.nome, { arquivo: r.arquivo, atualizado_em: r.atualizado_em, linhas: r.linhas }]));
  });

  // Funil da limpeza: quantos registros entraram, quantos saíram e por quê
  app.get("/exclusoes", async () => {
    const [totais] = await consultar<{ carregados: number; ids_reaproveitados: number }>(
      "exclusoes:totais",
      `SELECT (SELECT count(*) FROM dw.fato_acidente) AS carregados,
              (SELECT count(*) FROM (SELECT id_acidente FROM dw.fato_acidente
                                     GROUP BY id_acidente HAVING count(DISTINCT ano) > 1) r) AS ids_reaproveitados`,
    );
    const motivos = await consultar<{ motivo: string; registros: number }>(
      "exclusoes:motivos",
      `SELECT motivo, count(*) AS registros, min(ano) AS ano_min, max(ano) AS ano_max,
              count(*) FILTER (WHERE ano BETWEEN 2018 AND 2025) AS registros_2018_2025
       FROM dw.excecao GROUP BY motivo ORDER BY registros DESC`,
    );
    const porGrupo = await consultar(
      "exclusoes:periodo",
      `SELECT tr.grupo, count(*) AS acidentes
       ${JOINS}
       WHERE t.ano BETWEEN 2018 AND 2025
       GROUP BY tr.grupo ORDER BY acidentes DESC`,
    );
    const excluidos = motivos.reduce((soma, m) => soma + m.registros, 0);
    return { lidos: totais.carregados + excluidos, ...totais, motivos, periodo_2018_2025: porGrupo };
  });

  // Informações sobre a base: período, totais e fontes
  app.get("/sobre", async () => {
    const [resumo] = await consultar(
      "sobre",
      `SELECT min(t.data) AS inicio, max(t.data) AS fim, count(*) AS acidentes, sum(f.mortos) AS mortos,
              (SELECT count(*) FROM dw.excecao) AS registros_excluidos
       FROM dw.fato_acidente f JOIN dw.dim_tempo t USING (data_key)`,
    );
    return {
      ...resumo,
      recorte: "BR-116 no estado da Bahia",
      fontes: [
        "Polícia Rodoviária Federal: dados abertos de acidentes (datatran)",
        "DNIT: Sistema Nacional de Viação (SNV), bases geométricas",
        "ANTT: volume de tráfego nas praças de pedágio da ViaBahia",
      ],
    };
  });
}

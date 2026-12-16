// Conexão com o banco (usuário somente leitura) e cache das consultas em memória.
import pg from "pg";

// O pg devolve numeric e bigint como texto; convertemos para número.
// Datas ficam como texto "AAAA-MM-DD" para não sofrer deslocamento de fuso horário.
pg.types.setTypeParser(1700, (v) => parseFloat(v)); // numeric
pg.types.setTypeParser(20, (v) => parseInt(v, 10)); // bigint
pg.types.setTypeParser(1082, (v) => v); // date

export const pool = new pg.Pool({
  connectionString: process.env.API_DATABASE_URL,
  max: 10,
  statement_timeout: 10_000, // nenhuma consulta pode passar de 10 segundos
});

// Os dados só mudam quando o ETL roda de novo, então a mesma consulta
// pode ser reaproveitada por alguns minutos sem ir ao banco.
const TTL_MS = Number(process.env.CACHE_TTL_SEGUNDOS ?? 600) * 1000;
const MAX_ITENS = 500;
const cache = new Map<string, { expira: number; linhas: unknown[] }>();

export async function consultar<T = Record<string, unknown>>(
  chave: string,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const agora = Date.now();
  const guardado = cache.get(chave);
  if (guardado && guardado.expira > agora) return guardado.linhas as T[];

  const { rows } = await pool.query(sql, params);
  cache.set(chave, { expira: agora + TTL_MS, linhas: rows });
  if (cache.size > MAX_ITENS) {
    const maisAntiga = cache.keys().next().value;
    if (maisAntiga !== undefined) cache.delete(maisAntiga);
  }
  return rows as T[];
}

export const CACHE_TTL_SEGUNDOS = TTL_MS / 1000;

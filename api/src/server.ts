// Ponto de entrada da API: configura CORS, limite de requisições e tratamento de erros.
import Fastify, { type FastifyError } from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { ZodError } from "zod";
import { rotas } from "./rotas.js";
import { pool } from "./db.js";

const PORTA = Number(process.env.PORT ?? 3000);
const ORIGENS = (process.env.CORS_ORIGIN ?? "http://localhost:5173,http://localhost:8080")
  .split(",")
  .map((o) => o.trim());

async function main() {
  if (!process.env.API_DATABASE_URL) {
    console.error("API_DATABASE_URL não definida. Confira o arquivo .env.");
    process.exit(1);
  }

  const app = Fastify({ logger: true, trustProxy: true });

  // Só o site do projeto pode chamar a API pelo navegador, e só com GET.
  await app.register(cors, { origin: ORIGENS, methods: ["GET"] });

  // Limite de requisições por endereço IP. Passou disso, responde 429.
  await app.register(rateLimit, {
    max: Number(process.env.RATE_LIMIT_MAX ?? 100),
    timeWindow: "1 minute",
    errorResponseBuilder: (_req, ctx) => ({
      statusCode: 429,
      error: "Too Many Requests",
      message: `Muitas requisições. Tente de novo em ${Math.ceil(ctx.ttl / 1000)} segundos.`,
    }),
  });

  app.setErrorHandler((erro: FastifyError | ZodError, req, reply) => {
    if (erro instanceof ZodError) {
      return reply.status(400).send({
        erro: "Parâmetros inválidos",
        detalhes: erro.issues.map((i) => ({ campo: i.path.join("."), problema: i.message })),
      });
    }
    const status = erro.statusCode ?? 500;
    if (status >= 500) req.log.error(erro);
    // Em erro interno, não expõe detalhes do banco para quem chamou.
    return reply.status(status).send({ erro: status >= 500 ? "Erro interno" : erro.message });
  });

  await app.register(rotas, { prefix: "/api" });
  app.addHook("onClose", async () => pool.end());

  await app.listen({ port: PORTA, host: "0.0.0.0" });
}

main();

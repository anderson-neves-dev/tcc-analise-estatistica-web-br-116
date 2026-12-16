-- Cria o usuário que a API usa para acessar o banco: só pode LER o schema dw.
-- Rodar uma vez (e de novo se trocar a senha). A senha vem da variável psql "senha".
--   docker-compose exec -T db psql -U tcc -d br116 -v senha="..." < sql/usuario_leitura.sql

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'api_leitura') THEN
    CREATE ROLE api_leitura LOGIN;
  END IF;
END $$;

ALTER ROLE api_leitura WITH LOGIN PASSWORD :'senha';

-- Proteção extra: toda transação desse usuário é somente leitura.
ALTER ROLE api_leitura SET default_transaction_read_only = on;

-- O schema dw é apagado e recriado a cada carga. Os privilégios padrão abaixo fazem
-- com que todo schema e toda tabela criados pelo usuário tcc já nasçam legíveis pela API.
ALTER DEFAULT PRIVILEGES FOR ROLE tcc GRANT USAGE ON SCHEMAS TO api_leitura;
ALTER DEFAULT PRIVILEGES FOR ROLE tcc GRANT SELECT ON TABLES TO api_leitura;

-- E para o que já existe agora:
GRANT USAGE ON SCHEMA dw TO api_leitura;
GRANT SELECT ON ALL TABLES IN SCHEMA dw TO api_leitura;

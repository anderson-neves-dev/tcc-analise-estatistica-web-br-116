# Site do TCC (pasta web/)

## O que veio neste pacote

| Arquivo | O que mudou |
|---|---|
| `web/` | O site inteiro (React + Vite + TypeScript + Tailwind). |
| `docker-compose.yml` | Novo serviço `web` na porta 8080. A API continua na 3001. |
| `api/src/rotas.ts` | Rotas novas: `/resultados`, `/exclusoes`, `/pontos-mapa`, `/acidente`. A `/rodovia` agora diz o tipo de pista de cada segmento. |
| `etl/src/load/carregar_postgres.py` | Também carrega os resultados das análises (tabela `dw.resultado_analise`). |
| `etl/src/analysis/robustez.py` | Agora salva `robustez_cenarios.csv`. |
| `etl/src/analysis/normalizar_trafego.py` | Agora salva `taxas_trafego_razao.csv`. |
| `.gitignore` | Ignora as pastas `dist/`. |

## Subir o site

```bash
# 1. Gerar os dois CSVs novos e recarregar o banco
docker-compose run --rm etl python src/analysis/normalizar_trafego.py
docker-compose run --rm etl python src/analysis/robustez.py
docker-compose run --rm etl python src/load/carregar_postgres.py

# 2. Construir e subir a API e o site
docker-compose build api web
docker-compose up -d api web
```

Abra **http://localhost:8080**.

## Editar seus dados pessoais

Tudo fica em `web/src/dados/informacoesDoProjeto.ts` (nome, orientador, campus, e-mail, LinkedIn).
Depois de editar: `docker-compose build web && docker-compose up -d web`.

## Desenvolver com recarga automática (opcional, precisa de Node 20 ou mais novo)

```bash
cd web
npm install
npm run dev        # abre em http://localhost:5173 e usa a API da porta 3001
```

## Onde fica cada coisa

```
web/src/
  paginas/        uma página por item do menu
  componentes/
    layout/       barra de navegação, rodapé, cabeçalhos
    comum/        modal, cartões, filtros, tabela, mensagens de erro
    graficos/     moldura do gráfico (com ampliar e ver tabela) e os gráficos reutilizáveis
    painel/       cada gráfico do painel, já ligado aos dados
    mapa/         mapa de calor, pontos, rodovia, filtros e legenda
    pipeline/     fluxo das etapas, funil de exclusões, modelo estrela
    dicionario/   tabela do dicionário
  dados/          textos fixos: etapas, fontes, dicionário, informações do projeto
  servicos/       clienteApi.ts: todas as chamadas à API
  ganchos/        hooks que buscam os dados (com cache)
  tipos/          formato das respostas da API
  utilitarios/    formatação de números e datas no padrão brasileiro
  constantes/     cores e nomes dos grupos de pista
```

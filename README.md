# ai-ops-infrastructure

A self-hosted AI automation stack running in production on a VPS: n8n for workflow orchestration, Flowise for RAG/chat agents, and Postgres with pgvector for embeddings — fronted by Nginx with TLS.

This isn't a tutorial fork — it's the actual infrastructure behind live client-facing chat and RAG demos, exported here (sanitized) to show the architecture.

## Stack

| Layer | Tech |
|---|---|
| Workflow orchestration | [n8n](https://n8n.io) (self-hosted, Docker) |
| RAG / chat agents | [Flowise](https://flowiseai.com) |
| Vector store | Postgres + [pgvector](https://github.com/pgvector/pgvector) |
| Reverse proxy / TLS | Nginx + Let's Encrypt |
| Host | Self-managed VPS (Docker Compose) |

## What's running

- 10 n8n workflows imported and active (web scraping, RAG pipelines, video transcription, lead capture, invoice processing)
- 3 Flowise chatflows in production (a knowledge agent, a RAG assistant, and a product-catalog agent)
- A Postgres/pgvector store backing retrieval for the RAG agents
- A lightweight demo portal (`demo-portal/`) that showcases the chatflows to prospective clients

## Layout

```
docker-compose.yml     # service definitions (postgres, n8n, flowise)
workflows/             # sample exported n8n workflow definitions
demo-portal/           # static client-facing demo UI for the chatflows
mcp-servers/           # MCP server integrations (Gmail, Google Sheets) used by workflows
```

## Running it yourself

All secrets (DB credentials, n8n encryption key, service ports) are read from a local `.env` file (not included — see `.env` variables referenced in `docker-compose.yml`: `POSTGRES_USER`, `POSTGRES_DB`, `N8N_PORT`, `N8N_ENCRYPTION_KEY`, `TIMEZONE`, `FLOWISE_PORT`, `FLOWISE_PASSWORD`).

```bash
cp .env.example .env   # fill in your own values
docker compose up -d
```

n8n and Flowise data persist in `./volumes/` (gitignored). Backups and any exported credentials are intentionally excluded from this repo.

## Note

Live URLs, IPs, and credentials have been stripped from this export. What's here is the architecture and working config, not the production endpoints.

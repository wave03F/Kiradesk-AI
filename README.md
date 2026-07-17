# KiraDesk AI

**AI-Powered IT Support & Knowledge Management Platform**

KiraDesk AI is a full-stack platform that combines conversational AI, a
retrieval-augmented knowledge base (RAG), automated ticketing, and
analytics dashboards to streamline IT support operations. It is designed
to reduce first-response time, deflect repetitive tickets, and give
support teams a single source of truth for institutional knowledge.

## Key Features

- **AI Chat Assistant** — Context-aware troubleshooting powered by
  retrieval-augmented generation over your internal knowledge base.
- **Knowledge Base (RAG)** — Vector-indexed documents (`pgvector`) with
  semantic search for accurate, sourced answers.
- **Automated Ticketing** — AI-assisted ticket creation, triage, and
  routing, with full audit trails.
- **Analytics Dashboard** — Operational insights into ticket volume,
  resolution time, and knowledge base usage.
- **Pluggable AI Providers** — Swap between Kira, OpenAI, Gemini, Claude,
  or self-hosted Ollama models via configuration, with no code changes.

## Tech Stack

| Layer            | Technology                                                          |
| ----------------- | -------------------------------------------------------------------- |
| Frontend          | Next.js 14 (App Router), TypeScript, Tailwind CSS, Zustand, React Query |
| Backend           | NestJS 10, TypeScript, Prisma ORM                                    |
| Database          | PostgreSQL 16 + pgvector                                             |
| Cache / Session   | Redis 7                                                               |
| Object Storage    | MinIO (S3-compatible)                                                 |
| AI Providers      | Kira / OpenAI / Gemini / Claude / Ollama (configurable, hot-swappable) |

## Architecture

```
                     Next.js (Frontend)
                            │
              ┌─────────────┴─────────────┐
          AI Chat API                 Ticket API
              └─────────────┬─────────────┘
                            │
                     NestJS (Backend)
                            │
        ┌───────────────────┼───────────────────┐
   PostgreSQL             Redis            Object Storage
   (pgvector)            (session)         (PDF / Image)
```

The frontend communicates with a single NestJS backend that exposes
domain-scoped modules (chat, tickets, knowledge, etc.). The backend
persists relational data and vector embeddings in PostgreSQL,
uses Redis for caching and session state, and offloads binary assets
(documents, images) to MinIO.

## Getting Started

### Prerequisites

- Node.js 18+
- Docker & Docker Compose
- npm (or a compatible package manager)

### 1. Start Infrastructure

```bash
docker compose up -d
```

This provisions the following local services:

| Service            | Endpoint                                    |
| ------------------- | -------------------------------------------- |
| PostgreSQL (pgvector) | `localhost:5432`                          |
| Redis                | `localhost:6379`                          |
| MinIO API            | `localhost:9000`                          |
| MinIO Console        | `localhost:9001`                          |

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run start:dev
```

- API: `http://localhost:4000/api`
- Swagger docs: `http://localhost:4000/docs`

### 3. Frontend Setup

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

- App: `http://localhost:3000`

## Project Structure

### Backend Modules

`auth` · `users` · `roles` · `ai` · `embeddings` · `chat` · `knowledge` ·
`documents` · `ticket` · `dashboard` · `notification` · `upload` ·
`search` · `analytics` · `audit` · `common`

### Frontend Pages

`Chat` · `Knowledge` · `Ticket` · `Dashboard` · `Analytics` · `Settings` ·
`Profile` · `Admin`

## Roadmap

- [ ] Add additional sections here (e.g., testing, deployment, CI/CD,
      contribution guidelines) as the project matures.

## License

_Specify your license here (e.g., MIT, Apache 2.0, or Proprietary)._

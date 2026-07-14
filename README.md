# KiraDesk AI

AI IT Support & Knowledge Management Platform.

แพลตฟอร์มช่วยงาน IT Support ด้วย AI — แชทช่วยแก้ปัญหา, จัดการฐานความรู้ (RAG),
ระบบ Ticket อัตโนมัติ และ Dashboard วิเคราะห์ผล

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS, Zustand, React Query |
| Backend | NestJS 10, TypeScript, Prisma |
| Database | PostgreSQL 16 + pgvector |
| Cache / Session | Redis 7 |
| Object Storage | MinIO (S3-compatible) |
| AI Providers | Kira / OpenAI / Gemini / Claude / Ollama (สลับได้) |

## Architecture

```
        Next.js (Frontend)
              │
   ┌──────────┴──────────┐
 AI Chat API         Ticket API
   └──────────┬──────────┘
              │
           NestJS (Backend)
              │
 ┌────────────┼─────────────┐
 PostgreSQL  Redis      Object Storage
 (pgvector)  (session)   (PDF / Image)
```

## Getting Started

### 1. Start infrastructure

```bash
docker compose up -d
```

Services:
- Postgres (pgvector): `localhost:5432`
- Redis: `localhost:6379`
- MinIO: API `localhost:9000`, Console `localhost:9001`

### 2. Backend

```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate dev
npm run start:dev
```

API: `http://localhost:4000/api` — Swagger: `http://localhost:4000/docs`

### 3. Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

App: `http://localhost:3000`

## Modules

**Backend:** auth, users, roles, ai, embeddings, chat, knowledge, documents,
ticket, dashboard, notification, upload, search, analytics, audit, common

**Frontend pages:** Chat, Knowledge, Ticket, Dashboard, Analytics, Settings, Profile, Admin

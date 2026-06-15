# PaceApp 🏃

> A full-stack running & fitness app — track runs by GPS, analyze splits, follow other
> runners, and get AI-powered performance feedback. Built as a TypeScript monorepo with a
> React Native (Expo) client and a Fastify + Prisma + PostgreSQL API.

<p align="left">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=white">
  <img alt="Expo" src="https://img.shields.io/badge/Expo-SDK%2054-000020?logo=expo&logoColor=white">
  <img alt="Fastify" src="https://img.shields.io/badge/Fastify-API-000000?logo=fastify&logoColor=white">
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-DB-4169E1?logo=postgresql&logoColor=white">
  <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-green.svg">
</p>

> 🇧🇷 **Versão em português** mais abaixo → [Ver em português](#paceapp--português)

---

## Table of contents

- [What it does](#what-it-does)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Data model](#data-model)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Project structure](#project-structure)
- [Roadmap & status](#roadmap--status)
- [License](#license)

---

## What it does

PaceApp is a Strava-style running tracker. The mobile app records a run with GPS, and the
backend turns raw GPS points into a rich run record with pace, per-kilometer splits,
elevation gain, and an optional AI-generated performance summary.

**Core features**

- 📍 **Live GPS tracking** — real-time distance via the Haversine formula, live route map,
  pause/resume, and a single shared GPS session so switching tabs never drops the signal.
- ⏱️ **Run metrics** — duration, average/min/max pace, per-km splits (computed by
  interpolating GPS points so each kilometer closes accurately), and elevation gain.
- 📊 **Personal dashboard** — lifetime totals, monthly volume, and 5K/10K personal records.
- 👥 **Social** — follow/unfollow runners, user search, and a cursor-paginated activity feed.
- 🤖 **AI run analysis** — queued background job (BullMQ) that asks Claude for a coaching
  summary of a run; gracefully falls back to a local heuristic when no API key is set.
- 🔔 **Push notifications** — Expo push tokens, notified when an AI analysis finishes.
- 💳 **Subscriptions** — Stripe Checkout for a PREMIUM tier, with signature-verified webhooks
  gating premium features (AI analysis) behind an active subscription.
- 📴 **Offline-first** — runs that fail to upload are queued locally (AsyncStorage) and
  synced automatically when connectivity returns (NetInfo).
- 🔐 **Auth** — email/password with bcrypt hashing, short-lived JWT access tokens, and
  rotating refresh tokens stored as hashes.

## Tech stack

| Layer | Technologies |
|-------|--------------|
| **Mobile** | React Native 0.81, Expo SDK 54, Expo Router, `expo-location`, `react-native-maps`, `expo-notifications`, Zustand, AsyncStorage, NetInfo |
| **API** | Node.js, TypeScript (strict), Fastify, Zod validation, Prisma ORM, JWT (`jose`), bcryptjs |
| **Database** | PostgreSQL (via Prisma) |
| **Async / jobs** | BullMQ + Redis (ioredis) |
| **Integrations** | Anthropic Claude (AI analysis), Stripe (billing), AWS S3 (avatar uploads), AWS SNS (push fan-out) |
| **Tooling** | Turborepo, npm workspaces, OpenAPI/Swagger UI, Docker Compose, Terraform (IaC starter) |

## Architecture

```
┌─────────────────────────┐         ┌──────────────────────────────────────┐
│   Mobile (Expo / RN)     │         │            API (Fastify)             │
│                          │  HTTPS  │                                      │
│  GPS ─ Zustand store ─┐  │ ──────► │  auth · runs · social · users        │
│  Maps · Offline queue │  │  JWT    │  ai · billing · notifications        │
│  Auth session         │  │         │            │                         │
└─────────────────────────┘         │            ▼                         │
                                     │      Prisma ORM ──► PostgreSQL       │
                                     │            │                         │
                          enqueue ───┼──► BullMQ ─┴─► Redis                 │
                                     │       │                              │
                                     │       ▼  worker                      │
                                     │   Claude API ──► RunAnalysis         │
                                     │   Stripe (webhooks) · S3 · SNS       │
                                     └──────────────────────────────────────┘
```

- **Monorepo** managed by Turborepo + npm workspaces (`apps/*`, `packages/*`).
- **Shared types** live in `packages/shared-types` and are consumed by both client and API.
- **Stripe webhooks** are verified against the raw request body — a custom Fastify content-type
  parser preserves the raw buffer only for `POST /billing/webhook` so the signature check is valid.
- **Resilient by design** — the AI service and the job queue both degrade gracefully: if Redis
  or the Claude key is missing, the API still responds using a synchronous local fallback.
- **API docs** are auto-generated and served at `/docs` (OpenAPI / Swagger UI).

## Data model

Prisma models (PostgreSQL):

- **User** — profile, role (`FREE`/`PREMIUM`), aggregate totals.
- **RefreshToken** — hashed, per-user, expiring refresh tokens.
- **Run** — a recorded run with route polyline, pace, distance, elevation, start/end coords.
- **RunSplit** — per-kilometer split (pace, duration, elevation change).
- **RunAnalysis** — AI analysis with status (`PENDING`→`PROCESSING`→`COMPLETED`/`FAILED`).
- **Follow** — directed follower/following relationship.
- **PushDevice** — registered Expo push token per user.
- **Subscription** — Stripe-backed plan + status.

See [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma) for the full schema.

## Getting started

**Prerequisites:** Node.js 20+, npm 11+, Docker (for Postgres + Redis), and the Expo Go app
(or an Android/iOS simulator) for the mobile client.

```bash
# 1. Install dependencies (workspace-aware)
npm install

# 2. Configure environment
cp .env.example .env                 # API: DATABASE_URL, JWT_SECRET, ...
cp apps/mobile/.env.example apps/mobile/.env   # Mobile: EXPO_PUBLIC_API_URL

# 3. Start Postgres + Redis locally
docker compose -f infrastructure/docker/docker-compose.yml up -d

# 4. Run database migrations (and optionally seed)
npm --workspace @paceapp/api run prisma:migrate
npm --workspace @paceapp/api run prisma:seed   # optional

# 5. Start everything (API + mobile, in parallel via Turborepo)
npm run dev
```

Useful commands:

```bash
npm run typecheck                                  # type-check all workspaces
npm run build                                       # build all workspaces
cd apps/api && npm run dev                           # API only (tsx watch)
cd apps/mobile && npx expo start                     # mobile only
npm --workspace @paceapp/api run worker:analysis     # start the BullMQ analysis worker
npm --workspace @paceapp/api exec prisma studio      # browse the database
```

API docs (when the API is running): **http://localhost:3333/docs**

## Environment variables

All secrets are loaded from `.env` and are **never** committed. See `.env.example` for the
full list. Integrations are optional — the app runs locally with just the core variables, and
features that need a key degrade gracefully when it is absent.

| Variable | Used for | Required |
|----------|----------|----------|
| `DATABASE_URL` | PostgreSQL connection | ✅ Core |
| `JWT_SECRET` | Signing access/refresh tokens (use a long random value) | ✅ Core |
| `PORT`, `ACCESS_TOKEN_EXPIRES_SEC`, `REFRESH_TOKEN_EXPIRES_DAYS` | API config | ✅ Core |
| `EXPO_PUBLIC_API_URL` | Mobile → API base URL | ✅ Core (mobile) |
| `REDIS_URL` | BullMQ job queue | Optional |
| `CLAUDE_API_KEY`, `CLAUDE_MODEL` | AI run analysis | Optional |
| `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SUCCESS_URL`, `STRIPE_CANCEL_URL` | Subscriptions | Optional |
| `AWS_REGION`, `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SNS_TOPIC_ARN` | Avatar uploads (S3) & push fan-out (SNS) | Optional |

> ⚠️ Use **test** keys for Stripe and a dedicated, least-privilege IAM user for AWS when
> experimenting. Never commit real credentials.

## Project structure

```
PaceApp/
├── apps/
│   ├── api/                  # Fastify + Prisma API
│   │   ├── prisma/           # schema, migrations, seed
│   │   └── src/
│   │       ├── modules/      # auth · runs · social · users · ai · billing · notifications
│   │       ├── lib/          # prisma, tokens, password, queue
│   │       ├── middlewares/  # auth middleware
│   │       └── workers/      # BullMQ analysis worker
│   └── mobile/               # React Native + Expo client
│       ├── screens/          # auth, dashboard, active run, run detail, social, profile, upgrade
│       ├── components/       # GlassButton, GlassCard, ...
│       ├── hooks/            # useGPS, useRunTimer
│       ├── providers/        # auth + active-run session
│       ├── stores/           # Zustand active-run store
│       └── utils/            # haversine, pace, api client
├── packages/
│   └── shared-types/         # TypeScript types shared by API + mobile
├── infrastructure/
│   ├── docker/               # Postgres + Redis (docker-compose)
│   └── terraform/            # IaC starter
└── turbo.json                # Turborepo pipeline
```

## Roadmap & status

This is a portfolio project that grew feature-by-feature. Implemented today: auth, GPS
tracking, run persistence + splits, elevation, dashboard, avatars, public profiles, offline
sync, follows + feed, BullMQ worker, Claude analysis, push notifications, and Stripe
subscriptions. Possible next steps: automated tests, CI, and cloud deployment (the Terraform
module is a starting point for AWS RDS/ElastiCache/S3).

## License

Released under the [MIT License](LICENSE).

---
---

# PaceApp — Português

> Um app full-stack de corrida e fitness — rastreie corridas por GPS, analise os *splits*,
> siga outros corredores e receba feedback de desempenho gerado por IA. Construído como um
> monorepo TypeScript com cliente React Native (Expo) e API Fastify + Prisma + PostgreSQL.

## O que faz

O PaceApp é um rastreador de corridas no estilo Strava. O app mobile grava a corrida por GPS,
e o backend transforma os pontos brutos de GPS em um registro completo com pace, *splits* por
quilômetro, ganho de elevação e um resumo de desempenho opcional gerado por IA.

**Funcionalidades principais**

- 📍 **Rastreamento GPS ao vivo** — distância em tempo real via fórmula de Haversine, mapa da
  rota ao vivo, pausar/retomar e uma única sessão de GPS compartilhada (trocar de aba não
  interrompe o sinal).
- ⏱️ **Métricas da corrida** — duração, pace médio/mín/máx, *splits* por km (calculados por
  interpolação dos pontos de GPS para fechar cada km com precisão) e ganho de elevação.
- 📊 **Dashboard pessoal** — totais gerais, volume no mês e recordes pessoais de 5K/10K.
- 👥 **Social** — seguir/deixar de seguir, busca de usuários e feed paginado por cursor.
- 🤖 **Análise por IA** — job em background (BullMQ) que pede ao Claude um resumo de coaching;
  cai para uma heurística local quando não há chave de API configurada.
- 🔔 **Notificações push** — tokens Expo, com aviso quando a análise de IA fica pronta.
- 💳 **Assinaturas** — Stripe Checkout para o plano PREMIUM, com webhooks de assinatura
  verificada liberando recursos premium (análise de IA).
- 📴 **Offline-first** — corridas que falham no upload são enfileiradas localmente
  (AsyncStorage) e sincronizadas automaticamente quando a conexão volta (NetInfo).
- 🔐 **Autenticação** — e-mail/senha com hash bcrypt, JWT de acesso de curta duração e refresh
  tokens rotativos armazenados como hash.

## Stack

| Camada | Tecnologias |
|--------|-------------|
| **Mobile** | React Native 0.81, Expo SDK 54, Expo Router, `expo-location`, `react-native-maps`, `expo-notifications`, Zustand, AsyncStorage, NetInfo |
| **API** | Node.js, TypeScript (strict), Fastify, validação com Zod, Prisma ORM, JWT (`jose`), bcryptjs |
| **Banco** | PostgreSQL (via Prisma) |
| **Filas / jobs** | BullMQ + Redis (ioredis) |
| **Integrações** | Anthropic Claude (análise IA), Stripe (cobrança), AWS S3 (avatares), AWS SNS (push) |
| **Ferramentas** | Turborepo, npm workspaces, OpenAPI/Swagger UI, Docker Compose, Terraform |

## Como rodar localmente

**Pré-requisitos:** Node.js 20+, npm 11+, Docker (Postgres + Redis) e o app Expo Go (ou um
emulador Android/iOS).

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env
cp apps/mobile/.env.example apps/mobile/.env

# 3. Subir Postgres + Redis
docker compose -f infrastructure/docker/docker-compose.yml up -d

# 4. Rodar as migrations (e, se quiser, o seed)
npm --workspace @paceapp/api run prisma:migrate
npm --workspace @paceapp/api run prisma:seed   # opcional

# 5. Rodar tudo (API + mobile, em paralelo via Turborepo)
npm run dev
```

Documentação da API (com a API rodando): **http://localhost:3333/docs**

## Variáveis de ambiente

Todos os segredos vêm do `.env` e **nunca** são versionados (veja `.env.example`). As
integrações são opcionais — o app roda localmente apenas com as variáveis principais, e os
recursos que precisam de chave degradam de forma elegante quando ela não está presente.

Principais (obrigatórias): `DATABASE_URL`, `JWT_SECRET`, `PORT` e `EXPO_PUBLIC_API_URL` no
mobile. Opcionais por integração: `REDIS_URL` (filas), `CLAUDE_API_KEY` (IA), `STRIPE_*`
(assinaturas), `AWS_*` (S3/SNS). Veja a tabela completa na seção em inglês acima.

> ⚠️ Use chaves de **teste** do Stripe e um usuário IAM dedicado e com permissões mínimas na
> AWS ao experimentar. Nunca versione credenciais reais.

## Licença

Distribuído sob a [Licença MIT](LICENSE).

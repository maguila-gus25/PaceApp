# 🏃 RunTrack — Plano Completo de Execução
### Aplicativo de Corrida Full Stack para Portfólio

> **Stack:** React Native + Node.js + PostgreSQL + Firebase + Stripe + AWS  
> **Nível de impacto:** Júnior competitivo → Pleno  
> **Tempo estimado:** 30–40 dias

---

## Sumário

1. [Arquitetura Ideal](#1-arquitetura-ideal)
2. [Stack Moderna 2026](#2-stack-moderna-2026)
3. [Funcionalidades MVP](#3-funcionalidades-mvp)
4. [Funcionalidades Premium](#4-funcionalidades-premium)
5. [Features "Uau"](#5-features-uau)
6. [Estrutura de Pastas Profissional](#6-estrutura-de-pastas-profissional)
7. [Modelo de Banco de Dados](#7-modelo-de-banco-de-dados)
8. [APIs Necessárias](#8-apis-necessárias)
9. [Cronograma de 30 Dias](#9-cronograma-de-30-dias)
   - [Corrida ativa unificada (timer + GPS + mapa)](#corrida-ativa-unificada)
10. [Modo Contratação](#10-modo-contratação)

---

## 1. Arquitetura Ideal

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENTE                              │
│              React Native (Expo) + TypeScript               │
│     GPS Nativo │ Mapbox │ Charts │ Push Notifications       │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS / WebSocket
┌──────────────────────────▼──────────────────────────────────┐
│                     API GATEWAY                             │
│              AWS API Gateway / Nginx Reverse Proxy          │
│           Rate Limiting │ Auth Middleware │ Logging         │
└──────────────────────────┬──────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        ▼                  ▼                  ▼
┌───────────────┐ ┌────────────────┐ ┌────────────────┐
│  REST API     │ │  WebSocket     │ │  Worker        │
│  Node.js +    │ │  Server        │ │  (Bull Queue)  │
│  Fastify      │ │  Socket.io     │ │  Análises IA   │
└───────┬───────┘ └───────┬────────┘ └───────┬────────┘
        │                 │                  │
        └─────────────────┼──────────────────┘
                          │
        ┌─────────────────┼──────────────────┐
        ▼                 ▼                  ▼
┌───────────────┐ ┌───────────────┐ ┌────────────────┐
│  PostgreSQL   │ │  Redis        │ │  Firebase      │
│  (RDS)        │ │  Cache +      │ │  Realtime DB   │
│  Dados gerais │ │  Sessões      │ │  Corrida ao    │
│               │ │               │ │  vivo          │
└───────────────┘ └───────────────┘ └────────────────┘
        │
        ▼
┌───────────────────────────────────────────────────────────┐
│                    AWS ECOSYSTEM                          │
│  S3 (fotos de perfil, GPX exports)                       │
│  CloudFront (assets estáticos)                           │
│  SNS (notificações push via Expo)                        │
│  Lambda (webhooks Stripe, processamento pós-corrida)     │
│  CloudWatch (logs e métricas)                            │
└───────────────────────────────────────────────────────────┘
        │
        ▼
┌───────────────┐
│    Stripe     │
│  Subscriptions│
│  Premium Plan │
└───────────────┘
```

### Fluxo de uma corrida em tempo real

```
Usuário inicia corrida
        │
        ▼
GPS nativo coleta coordenadas (1x/segundo)
        │
        ▼
Firebase Realtime DB atualiza posição ao vivo
        │ (para corridas em grupo / desafios)
        ▼
Ao finalizar: payload completo enviado para REST API
        │
        ▼
Worker processa: calcula splits, pace médio, altitude, zonas de FC
        │
        ▼
IA gera análise da corrida + sugestões de treino
        │
        ▼
Push notification: "Sua análise está pronta"
```

---

## 2. Stack Moderna 2026

### Frontend (Mobile)

| Camada | Tecnologia | Motivo |
|---|---|---|
| Framework | React Native + Expo SDK 51 | Cross-platform, deploy rápido |
| Linguagem | TypeScript 5.x | Obrigatório em 2026 |
| Navegação | Expo Router v3 | File-based routing nativo |
| Estado Global | Zustand | Simples, performático |
| Cache/Queries | TanStack Query v5 | Padrão da indústria |
| Mapas | Mapbox SDK | Melhor que Google Maps para corrida |
| Charts | Victory Native XL | Gráficos performáticos para RN |
| Animações | Reanimated 3 | 60fps nativo |
| Formulários | React Hook Form + Zod | Validação com TypeScript |
| Estilo | NativeWind (Tailwind) | Produtividade alta |
| Testes | Jest + Testing Library | Cobertura de componentes |

### Backend

| Camada | Tecnologia | Motivo |
|---|---|---|
| Runtime | Node.js 22 LTS | Estável, performance |
| Framework | Fastify 4 | 3x mais rápido que Express |
| Linguagem | TypeScript 5.x | Type safety no servidor |
| ORM | Prisma 5 | Migrations, type-safe queries |
| Validação | Zod | Schema compartilhado com frontend |
| Realtime | Socket.io | Corridas em grupo ao vivo |
| Filas | BullMQ + Redis | Workers assíncronos |
| Auth | JWT + Refresh Tokens | Stateless, escalável |
| Testes | Vitest + Supertest | Unit + Integration |
| Documentação | Swagger (via Fastify plugin) | Auto-gerada |

### Infraestrutura

| Serviço | Uso |
|---|---|
| PostgreSQL (RDS) | Dados principais |
| Redis (ElastiCache) | Cache, sessões, filas BullMQ |
| Firebase Realtime DB | Posição GPS ao vivo durante corrida |
| AWS S3 | Fotos de perfil, exports GPX |
| AWS SNS + Expo Push | Notificações push |
| AWS Lambda | Webhooks Stripe, processamento pós-corrida |
| Stripe | Assinaturas premium |
| Vercel / Railway | Deploy do backend |
| Expo EAS Build | Build e distribuição do app |

---

## 3. Funcionalidades MVP

> Mínimo necessário para o projeto funcionar e impressionar.

### Autenticação
- [x] Cadastro com email/senha
- [x] Login com JWT + Refresh Token
- [x] Login social (Google via Expo AuthSession)
- [x] Tela de perfil com foto (upload para S3)

### Rastreamento de corrida
- [x] Iniciar/pausar/finalizar corrida
- [x] GPS em tempo real com rastreamento de rota
- [x] Cálculo de distância (Haversine formula)
- [x] Pace atual e médio (min/km)
- [x] Timer de corrida
- [x] Mapa ao vivo com polyline da rota
- [x] Elevação acumulada

### Histórico e dados
- [x] Feed de corridas passadas
- [x] Detalhe de corrida: mapa completo da rota, splits por km, gráfico de pace, gráfico de altitude
- [x] Estatísticas pessoais: total de km, corridas no mês, PR (personal record)

### Monetização básica
- [x] Plano gratuito (3 corridas analisadas/mês)
- [x] Plano Premium via Stripe Subscription
- [x] Webhook de pagamento funcionando

---

## 4. Funcionalidades Premium

> O que diferencia do portfólio médio.

### Treinamento inteligente
- [ ] Planos de treino personalizados (5k, 10k, meia-maratona, maratona)
- [ ] Calendário de treinos com dias programados
- [ ] % de conclusão do plano semanal
- [ ] Sugestão de pace-alvo baseado no histórico

### Social e desafios
- [ ] Seguir outros corredores
- [ ] Feed social com corridas dos seguidos
- [ ] Desafios de distância mensal (ex: "Corra 100km em dezembro")
- [ ] Ranking de desafios com posição ao vivo
- [ ] Corrida em grupo com posições no mapa em tempo real (Firebase)

### Analytics avançado
- [ ] Dashboard semanal/mensal com tendências
- [ ] Gráfico de evolução de pace ao longo dos meses
- [ ] Zonas de frequência cardíaca (integração com dados do wearable via Health Connect / Apple Health)
- [ ] Comparação entre corridas na mesma rota
- [ ] Relatório mensal em PDF exportável

### Funcionalidades de produto
- [ ] Modo offline com sync posterior (AsyncStorage + background sync)
- [ ] Export de rota em GPX (para Garmin, Strava)
- [ ] Widget de iOS/Android com últimas estatísticas
- [ ] Conquistas e badges (primeira corrida, 100km totais, etc.)

---

## 5. Features "Uau"

> Recursos que fazem recrutador pensar: *"esse cara constrói produto de verdade."*

---

### Feature Uau #1 — Análise de corrida com IA

**O que é:** Após cada corrida, um worker processa os dados e a IA (Claude API) gera uma análise personalizada de 3–5 parágrafos com feedback sobre performance, pontos de melhora e sugestão para o próximo treino.

**Exemplo de output:**
> *"Sua corrida de hoje mostrou um negative split consistente — você correu o segundo km 8 segundos mais rápido que o primeiro, o que é tecnicamente correto. Seu pace médio de 5:42/km representa uma melhora de 6% em relação à sua última corrida de 8km. O principal ponto de atenção é o km 5, onde seu pace caiu para 6:10 — provavelmente por fadiga acumulada. Para sua próxima corrida longa, sugerimos manter 5:50/km constante até o km 6..."*

**Como implementar:**
```javascript
// worker/analyzeRun.ts
const analyzeRun = async (runId: string) => {
  const run = await prisma.run.findUnique({
    where: { id: runId },
    include: { splits: true, user: true }
  });

  const prompt = buildAnalysisPrompt(run); // formata dados estruturados

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1000,
    messages: [{ role: 'user', content: prompt }]
  });

  await prisma.runAnalysis.create({
    data: { runId, content: response.content[0].text }
  });

  await sendPushNotification(run.user.expoPushToken, 'Sua análise de corrida está pronta!');
};
```

---

### Feature Uau #2 — Corrida em grupo com posições ao vivo

**O que é:** Sala de corrida onde até 10 pessoas correm ao mesmo tempo, vendo as posições umas das outras no mapa em tempo real. Firebase Realtime DB garante latência de ~200ms.

**Fluxo:**
```
Criador cria sala → Gera código de 6 dígitos
    │
    ▼
Outros usuários entram com o código
    │
    ▼
Countdown: 3... 2... 1... GO!
    │
    ▼
Cada device publica posição no Firebase a cada 2s:
/rooms/{roomId}/participants/{userId}/position
    │
    ▼
Mapa mostra avatares de todos os participantes
    │
    ▼
Ao finalizar: ranking por distância ou pace médio
```

**Schema Firebase:**
```json
{
  "rooms": {
    "ABC123": {
      "status": "running",
      "startedAt": 1700000000,
      "participants": {
        "user_1": {
          "name": "João",
          "avatar": "https://...",
          "position": { "lat": -27.5, "lng": -48.5 },
          "distance": 3420,
          "pace": 542,
          "updatedAt": 1700000120
        }
      }
    }
  }
}
```

---

### Feature Uau #3 — Modo Coach com voz

**O que é:** Durante a corrida, o app fala instruções no fone sem o usuário tirar o celular do bolso. "Pace atual: 5 minutos e 30 segundos. Você está 15 segundos acima do alvo. Acelere levemente."

**Como implementar:**
- React Native TTS (expo-speech) para síntese de voz nativa
- Configurável: fala a cada km, a cada 5 minutos, ou quando sai da zona de pace
- Integração com fones Bluetooth (funciona com tela bloqueada)
- Script de voz gerado dinamicamente baseado na performance em tempo real

---

### Feature Uau #4 — Heatmap de rotas da cidade

**O que é:** Mapa público mostrando onde os usuários da plataforma mais correm na cidade (agregado e anônimo). Semelhante ao Global Heatmap do Strava.

**Como implementar:**
- Agregação de coordenadas de todas as corridas públicas
- Renderização com deck.gl HeatmapLayer no frontend
- Cache da query pesada no Redis (atualizado a cada 24h via Lambda)
- Pode ser filtrado por período (última semana, mês, all time)

**Por que impressiona:** Demonstra que você pensa em produto além do próprio usuário. Cria valor comunitário e usa técnicas de visualização de dados geoespaciais que poucos desenvolvedores dominam.

---

### Feature Uau #5 — Predição de performance com ML leve

**O que é:** Baseado nas últimas 10 corridas, o app prediz seu tempo estimado para completar 5km, 10km e 21km.

**Como implementar:**
- Regressão linear simples sobre os dados históricos do usuário
- Implementado no backend com mathjs (sem dependência de Python)
- Exibido como "Baseado no seu histórico, você faria 5km em ~28min"
- Mostra intervalo de confiança: "Entre 26min e 31min"
- Atualizado após cada corrida

---

## 6. Estrutura de Pastas Profissional

```
runtrack/
│
├── apps/
│   │
│   ├── mobile/                          # React Native + Expo
│   │   ├── app/                         # Expo Router (file-based)
│   │   │   ├── (auth)/
│   │   │   │   ├── login.tsx
│   │   │   │   └── register.tsx
│   │   │   ├── (tabs)/
│   │   │   │   ├── index.tsx            # Feed de corridas
│   │   │   │   ├── run.tsx              # Tela de corrida ativa
│   │   │   │   ├── stats.tsx            # Dashboard pessoal
│   │   │   │   ├── social.tsx           # Social feed
│   │   │   │   └── profile.tsx
│   │   │   ├── run/
│   │   │   │   └── [id].tsx             # Detalhe de corrida
│   │   │   ├── room/
│   │   │   │   └── [code].tsx           # Sala de corrida em grupo
│   │   │   └── _layout.tsx
│   │   │
│   │   ├── components/
│   │   │   ├── run/
│   │   │   │   ├── ActiveRunMap.tsx      # Mapa durante corrida
│   │   │   │   ├── RunMetrics.tsx        # Pace, distância, tempo
│   │   │   │   ├── SplitsTable.tsx       # Tabela de splits por km
│   │   │   │   └── ElevationChart.tsx
│   │   │   ├── stats/
│   │   │   │   ├── WeeklyChart.tsx
│   │   │   │   ├── PaceEvolutionChart.tsx
│   │   │   │   └── PersonalRecords.tsx
│   │   │   ├── social/
│   │   │   │   ├── RunCard.tsx
│   │   │   │   └── ChallengeCard.tsx
│   │   │   └── ui/
│   │   │       ├── Button.tsx
│   │   │       ├── Avatar.tsx
│   │   │       └── Badge.tsx
│   │   │
│   │   ├── hooks/
│   │   │   ├── useGPS.ts                # Hook de GPS com expo-location
│   │   │   ├── useRunTracker.ts         # Lógica de corrida ativa
│   │   │   ├── useHeartRate.ts          # Health Connect / Apple Health
│   │   │   └── useFirebaseRoom.ts       # Corrida em grupo (Firebase)
│   │   │
│   │   ├── stores/
│   │   │   ├── activeRunStore.ts        # Zustand: corrida em andamento
│   │   │   ├── authStore.ts
│   │   │   └── settingsStore.ts
│   │   │
│   │   ├── services/
│   │   │   ├── api.ts                   # Axios instance configurado
│   │   │   ├── firebase.ts              # Firebase client config
│   │   │   └── stripe.ts
│   │   │
│   │   ├── utils/
│   │   │   ├── haversine.ts             # Cálculo de distância GPS
│   │   │   ├── pace.ts                  # Conversões de pace
│   │   │   ├── gpx.ts                   # Geração de arquivo GPX
│   │   │   └── zones.ts                 # Zonas de FC
│   │   │
│   │   ├── constants/
│   │   │   └── training-plans.ts
│   │   │
│   │   └── app.json                     # Config Expo
│   │
│   └── api/                             # Node.js + Fastify
│       ├── src/
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   │   ├── auth.routes.ts
│       │   │   │   ├── auth.service.ts
│       │   │   │   └── auth.schema.ts   # Schemas Zod
│       │   │   ├── runs/
│       │   │   │   ├── runs.routes.ts
│       │   │   │   ├── runs.service.ts
│       │   │   │   ├── runs.schema.ts
│       │   │   │   └── runs.repository.ts
│       │   │   ├── users/
│       │   │   ├── challenges/
│       │   │   ├── social/
│       │   │   └── subscriptions/
│       │   │
│       │   ├── workers/
│       │   │   ├── analyzeRun.worker.ts  # IA análise pós-corrida
│       │   │   ├── notifications.worker.ts
│       │   │   └── heatmap.worker.ts
│       │   │
│       │   ├── infrastructure/
│       │   │   ├── database/
│       │   │   │   ├── prisma.ts
│       │   │   │   └── redis.ts
│       │   │   ├── aws/
│       │   │   │   ├── s3.ts
│       │   │   │   └── sns.ts
│       │   │   ├── firebase/
│       │   │   │   └── admin.ts          # Firebase Admin SDK
│       │   │   └── stripe/
│       │   │       └── client.ts
│       │   │
│       │   ├── middlewares/
│       │   │   ├── auth.middleware.ts
│       │   │   ├── rateLimit.middleware.ts
│       │   │   └── logger.middleware.ts
│       │   │
│       │   ├── shared/
│       │   │   ├── errors.ts
│       │   │   └── types.ts
│       │   │
│       │   └── server.ts                 # Entry point Fastify
│       │
│       ├── prisma/
│       │   ├── schema.prisma
│       │   ├── migrations/
│       │   └── seed.ts
│       │
│       └── tests/
│           ├── unit/
│           └── integration/
│
├── packages/
│   └── shared-types/                     # Tipos compartilhados
│       ├── src/
│       │   ├── run.types.ts
│       │   ├── user.types.ts
│       │   └── index.ts
│       └── package.json
│
├── infrastructure/
│   ├── terraform/                        # IaC AWS
│   │   ├── main.tf
│   │   ├── rds.tf
│   │   ├── elasticache.tf
│   │   └── s3.tf
│   └── docker/
│       ├── docker-compose.yml            # Dev local
│       └── docker-compose.prod.yml
│
├── .github/
│   └── workflows/
│       ├── ci.yml                        # Testes em PR
│       ├── deploy-api.yml                # Deploy API automático
│       └── eas-build.yml                 # Build do app
│
├── turbo.json                            # Turborepo config
├── package.json                          # Workspace root
└── README.md
```

---

## 7. Modelo de Banco de Dados

### Diagrama de entidades

```
users ──────────── subscriptions
  │                      │
  ├── runs ──────── run_splits
  │     │
  │     └── run_analysis
  │
  ├── follows (self-referential)
  │
  ├── challenge_participants
  │         │
  │         └── challenges
  │
  └── achievements
```

### Schema Prisma completo

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── USUÁRIOS ───────────────────────────────────────────────

model User {
  id              String   @id @default(cuid())
  email           String   @unique
  passwordHash    String?
  name            String
  avatarUrl       String?
  bio             String?
  expoPushToken   String?  // para notificações push
  role            Role     @default(FREE)
  totalDistanceM  Int      @default(0)  // cache: metros totais
  totalRuns       Int      @default(0)  // cache: qtd corridas
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  runs             Run[]
  subscription     Subscription?
  following        Follow[]       @relation("Follower")
  followers        Follow[]       @relation("Following")
  challenges       ChallengeParticipant[]
  achievements     UserAchievement[]
  trainingPlan     TrainingPlan?

  @@index([email])
}

enum Role {
  FREE
  PREMIUM
}

// ─── CORRIDAS ───────────────────────────────────────────────

model Run {
  id              String     @id @default(cuid())
  userId          String
  user            User       @relation(fields: [userId], references: [id])

  // Dados principais
  startedAt       DateTime
  finishedAt      DateTime
  durationSeconds Int
  distanceMeters  Int
  avgPaceSecPerKm Int        // ex: 342 = 5:42/km
  maxPaceSecPerKm Int
  minPaceSecPerKm Int
  elevationGainM  Float      @default(0)
  elevationLossM  Float      @default(0)
  caloriesBurned  Int?

  // Rota
  routePolyline   Json       // array de { lat, lng, timestamp, altitude }
  startLat        Float
  startLng        Float
  endLat          Float
  endLng          Float
  mapImageUrl     String?    // snapshot da rota salvo no S3

  // Configurações
  isPublic        Boolean    @default(true)
  title           String?
  notes           String?
  weatherCondition String?   // sunny, cloudy, rainy
  surfaceType     String?    // road, trail, treadmill

  // Relações
  splits          RunSplit[]
  analysis        RunAnalysis?
  heartRateData   HeartRateData?

  createdAt       DateTime   @default(now())

  @@index([userId, startedAt])
  @@index([startedAt])
}

model RunSplit {
  id          String   @id @default(cuid())
  runId       String
  run         Run      @relation(fields: [runId], references: [id], onDelete: Cascade)
  kmNumber    Int      // 1, 2, 3...
  paceSecPerKm Int     // pace deste km específico
  durationSec Int
  elevationChange Float

  @@index([runId])
}

model RunAnalysis {
  id          String   @id @default(cuid())
  runId       String   @unique
  run         Run      @relation(fields: [runId], references: [id], onDelete: Cascade)
  content     String   // texto gerado pela IA
  strengths   String[] // pontos positivos identificados
  improvements String[] // pontos de melhora
  nextRunSuggestion String?
  generatedAt DateTime @default(now())
}

model HeartRateData {
  id          String   @id @default(cuid())
  runId       String   @unique
  run         Run      @relation(fields: [runId], references: [id], onDelete: Cascade)
  avgBpm      Int
  maxBpm      Int
  minBpm      Int
  zone1Percent Float   // 50-60% FCmax
  zone2Percent Float   // 60-70%
  zone3Percent Float   // 70-80%
  zone4Percent Float   // 80-90%
  zone5Percent Float   // 90-100%
  bpmTimeline Json     // array de { timestamp, bpm }
}

// ─── ASSINATURAS ────────────────────────────────────────────

model Subscription {
  id                     String             @id @default(cuid())
  userId                 String             @unique
  user                   User               @relation(fields: [userId], references: [id])
  stripeCustomerId       String             @unique
  stripeSubscriptionId   String?            @unique
  plan                   SubscriptionPlan   @default(FREE)
  status                 SubscriptionStatus @default(ACTIVE)
  currentPeriodStart     DateTime?
  currentPeriodEnd       DateTime?
  cancelAtPeriodEnd      Boolean            @default(false)
  createdAt              DateTime           @default(now())
  updatedAt              DateTime           @updatedAt
}

enum SubscriptionPlan {
  FREE
  PREMIUM_MONTHLY
  PREMIUM_YEARLY
}

enum SubscriptionStatus {
  ACTIVE
  PAST_DUE
  CANCELED
  TRIALING
}

// ─── SOCIAL ─────────────────────────────────────────────────

model Follow {
  id          String   @id @default(cuid())
  followerId  String
  follower    User     @relation("Follower", fields: [followerId], references: [id])
  followingId String
  following   User     @relation("Following", fields: [followingId], references: [id])
  createdAt   DateTime @default(now())

  @@unique([followerId, followingId])
  @@index([followerId])
  @@index([followingId])
}

// ─── DESAFIOS ────────────────────────────────────────────────

model Challenge {
  id           String      @id @default(cuid())
  title        String      // "Corra 100km em Dezembro"
  description  String
  targetKm     Float
  startDate    DateTime
  endDate      DateTime
  isPublic     Boolean     @default(true)
  creatorId    String

  participants ChallengeParticipant[]
  createdAt    DateTime    @default(now())
}

model ChallengeParticipant {
  id             String    @id @default(cuid())
  challengeId    String
  challenge      Challenge @relation(fields: [challengeId], references: [id])
  userId         String
  user           User      @relation(fields: [userId], references: [id])
  progressKm     Float     @default(0)
  completedAt    DateTime?
  joinedAt       DateTime  @default(now())

  @@unique([challengeId, userId])
}

// ─── CONQUISTAS ──────────────────────────────────────────────

model Achievement {
  id          String   @id @default(cuid())
  key         String   @unique  // ex: "first_run", "100km_total"
  title       String
  description String
  iconUrl     String
  condition   Json     // { type: "total_distance", value: 100000 }

  users       UserAchievement[]
}

model UserAchievement {
  id            String      @id @default(cuid())
  userId        String
  user          User        @relation(fields: [userId], references: [id])
  achievementId String
  achievement   Achievement @relation(fields: [achievementId], references: [id])
  unlockedAt    DateTime    @default(now())

  @@unique([userId, achievementId])
}

// ─── PLANOS DE TREINO ────────────────────────────────────────

model TrainingPlan {
  id          String    @id @default(cuid())
  userId      String    @unique
  user        User      @relation(fields: [userId], references: [id])
  goal        TrainingGoal
  startDate   DateTime
  endDate     DateTime
  sessions    TrainingSession[]
  createdAt   DateTime  @default(now())
}

enum TrainingGoal {
  FIVE_K
  TEN_K
  HALF_MARATHON
  MARATHON
  GENERAL_FITNESS
}

model TrainingSession {
  id           String          @id @default(cuid())
  planId       String
  plan         TrainingPlan    @relation(fields: [planId], references: [id])
  scheduledFor DateTime
  type         SessionType     // easy, tempo, intervals, long_run, rest
  targetDistKm Float?
  targetPace   String?         // ex: "5:30-5:50"
  description  String?
  completedRunId String?       // FK para Run quando concluído
  status       SessionStatus   @default(SCHEDULED)
}

enum SessionType {
  EASY
  TEMPO
  INTERVALS
  LONG_RUN
  REST
  RACE
}

enum SessionStatus {
  SCHEDULED
  COMPLETED
  SKIPPED
}
```

---

## 8. APIs Necessárias

### Autenticação
```
POST   /auth/register          Cadastro com email/senha
POST   /auth/login             Login, retorna access + refresh token
POST   /auth/refresh           Renova access token
POST   /auth/logout            Invalida refresh token
POST   /auth/google            Login social Google
```

### Corridas
```
POST   /runs                   Cria corrida (payload completo ao finalizar)
GET    /runs                   Lista corridas do usuário autenticado
GET    /runs/:id               Detalhe de uma corrida
DELETE /runs/:id               Deleta corrida
GET    /runs/:id/analysis      Retorna análise IA da corrida
GET    /runs/:id/export/gpx    Exporta corrida em formato GPX
```

### Usuários
```
GET    /users/me               Perfil do usuário autenticado
PATCH  /users/me               Atualiza perfil
POST   /users/me/avatar        Upload de foto (presigned URL para S3)
GET    /users/:id              Perfil público de outro usuário
GET    /users/:id/runs         Corridas públicas de outro usuário
GET    /users/:id/stats        Estatísticas públicas
```

### Social
```
POST   /follows/:userId        Seguir usuário
DELETE /follows/:userId        Deixar de seguir
GET    /feed                   Feed de corridas dos seguidos (paginado)
GET    /users/me/followers      Lista de seguidores
GET    /users/me/following      Lista de seguidos
```

### Desafios
```
POST   /challenges             Criar desafio
GET    /challenges             Listar desafios públicos ativos
GET    /challenges/:id         Detalhe + ranking do desafio
POST   /challenges/:id/join    Participar do desafio
GET    /challenges/:id/ranking Ranking atualizado
```

### Assinaturas
```
POST   /subscriptions/checkout   Cria Stripe Checkout Session
POST   /subscriptions/portal     Abre portal de gestão do Stripe
GET    /subscriptions/status     Status atual da assinatura
POST   /webhooks/stripe          Recebe eventos do Stripe (público, com assinatura)
```

### Analytics
```
GET    /analytics/summary        Resumo: km totais, corridas, PR
GET    /analytics/weekly         Dados semanais para gráfico
GET    /analytics/monthly        Dados mensais
GET    /analytics/heatmap        Coordenadas agregadas para heatmap
GET    /analytics/prediction     Predição de tempo para 5k/10k/21k
```

---

## 9. Cronograma de 30 Dias

<a id="corrida-ativa-unificada"></a>

### Corrida ativa unificada (timer + GPS + mapa)

**Requisito de produto:** durante uma sessão de corrida, **timer**, **GPS** (distância, pontos da rota) e **mapa** (polyline ao vivo) devem funcionar **ao mesmo tempo** e **sem interromper** quando o utilizador troca de vista (métricas em ecrã cheio, mapa, outra aba interna, etc.). O entregável da Semana 1 pressupõe uma **única sessão contínua**, não três fluxos independentes.

**Implementação recomendada**

- **Uma instância** de rastreamento GPS (`watchPositionAsync`) e **um** relógio da corrida (interval de 1s ou equivalente) vivem num **ancestral que não desmonta** enquanto a corrida estiver ativa: raiz da app (`App`), layout de um stack de “corrida ativa”, ou `ActiveRunProvider` que envolve tabs/rotas relacionadas.
- O **Zustand** (`activeRunStore` ou `useRunTracker`) continua a ser a **fonte de estado** visível (tempo, distância espelhada do GPS, `running` / `paused`). Os componentes **só leem e desenham**; não devem ser o único sítio onde o GPS é iniciado se esse componente puder desaparecer ao navegar.
- **Mapa (Dia 6):** o mapa é **vista** da mesma lista de coordenadas / store. **Não** abrir um segundo `watchPositionAsync` só para o mapa.
- **Modo demo / desenvolvimento:** evitar duas abas com **dois** `useGPS()` sem partilha de estado. Preferir observar o **mesmo** tracker (ex.: ecrã de debug que subscreve o store) ou desativar a demo durante uma corrida real.
- **Pausa:** ao pausar, parar **de forma coordenada** o timer e a subscrição GPS (ou congelar acumulados), alinhado com a UX do plano.

**Anti-padrão (explicitamente fora do plano):** timer + GPS apenas dentro de um `Screen` que **desmonta** ao mudar de tab — isso corta a sessão e impede cumprir o requisito acima.

**Referência nos dias 4–6:** aplicar esta secção ao implementar o hook GPS, a store/tela de corrida e o mapa; o Dia 7 reutiliza os mesmos dados agregados para `POST /runs`.

---

### Semana 1 — Fundação e GPS (dias 1–7)

**Objetivos:** projeto configurado, GPS funcionando, corrida básica gravando; **timer, GPS e mapa partilham a mesma sessão ativa** (ver [Corrida ativa unificada](#corrida-ativa-unificada)).

| Dia | Tarefa |
|-----|--------|
| 1 | Setup monorepo (Turborepo), expo init, fastify init, prisma init, docker-compose local |
| 2 | Schema do banco: users, runs, splits. Migrations. Seed de dados de teste |
| 3 | Auth completo: register, login, JWT, refresh token, middleware |
| 4 | Hook `useGPS` com expo-location. Lógica de distância com Haversine (**instância única** ao nível do provider de corrida; não só dentro de um ecrã que desmonta) |
| 5 | Store Zustand para corrida ativa. Tela de corrida: timer, pace, distância ao vivo (**timer no mesmo nível estável que o GPS**) |
| 6 | Mapa ao vivo com `react-native-maps`. Polyline em tempo real durante corrida (**lê a mesma rota / store; sem segundo GPS**) |
| 7 | Endpoint `POST /runs`. Salvar corrida completa no banco. Tela de detalhe básica |

**Entregável:** vídeo de corrida de 5 minutos gravada, com mapa, pace e distância salvos — com **sessão contínua** (trocar entre métricas e mapa não reinicia timer nem GPS).

---

### Semana 2 — Dados, Charts e Perfil (dias 8–14)

**Objetivos:** histórico funcional, gráficos, perfil com foto.

| Dia | Tarefa |
|-----|--------|
| 8 | Splits por km: cálculo e salvamento automático pós-corrida |
| 9 | Tela de detalhe completa: mapa da rota, tabela de splits, gráfico de pace |
| 10 | Gráfico de altitude (Victory Native). Dados de elevação via GPS |
| 11 | Dashboard pessoal: km totais, corridas no mês, PR de 5k/10k |
| 12 | Upload de foto de perfil: S3 presigned URL + exibição com cache |
| 13 | Tela de perfil público. Endpoints `GET /users/:id` e corridas públicas |
| 14 | Modo offline: AsyncStorage salva corrida se sem internet, sync ao reconectar |

**Entregável:** app com histórico, gráficos profissionais e perfil completo.

---

### Semana 3 — Social, IA e Monetização (dias 15–21)

**Objetivos:** funcionalidades que impressionam — IA + social + pagamento.

| Dia | Tarefa |
|-----|--------|
| 15 | Sistema de follows: endpoints + tela de busca de usuários |
| 16 | Feed social com corridas dos seguidos (paginado com cursor) |
| 17 | Worker BullMQ: após corrida salva, dispara análise IA |
| 18 | Integração Claude API: prompt de análise personalizado, salvar resultado |
| 19 | Notificação push quando análise fica pronta (AWS SNS + expo-notifications) |
| 20 | Stripe Subscription: checkout, webhook, atualização de role no banco |
| 21 | Tela de upgrade premium. Bloqueio de features para usuários free |

**Entregável:** análise de IA funcionando end-to-end e pagamento com Stripe.

---

### Semana 4 — Firebase, Desafios e Polimento (dias 22–30)

**Objetivos:** features "uau", testes, deploy, documentação.

| Dia | Tarefa |
|-----|--------|
| 22 | Firebase Realtime DB: corrida em grupo, salas com código de 6 dígitos |
| 23 | Mapa multiusuário: avatares dos participantes em tempo real |
| 24 | Sistema de desafios: criar, participar, ranking atualizado automaticamente |
| 25 | Conquistas: 5 badges implementados. Desbloqueio automático via worker |
| 26 | Export GPX. Tela de configurações. Widget iOS/Android (Expo Widgets) |
| 27 | Testes: Vitest para services críticos. Supertest para APIs principais |
| 28 | Deploy: API no Railway ou AWS ECS. EAS Build para preview do app |
| 29 | README profissional: arquitetura, decisões técnicas, GIF de demonstração |
| 30 | Revisão final, correção de bugs, publicação no GitHub com histórico limpo |

**Entregável:** projeto publicado, documentado, deployado e com URL funcionando.

---

## 10. Modo Contratação

### Que tipo de empresa se interessaria?

**Startups de healthtech e fitness:** Strava, Nike Run Club, Adidas Running e seus concorrentes menores precisam de exatamente esse perfil. Você teria um projeto que fala a língua delas.

**Empresas com apps mobile:** qualquer empresa que tenha app React Native no portfólio vai valorizar quem já entregou GPS, realtime, e background tasks em mobile.

**Scale-ups com AWS:** demonstrar conhecimento real de S3, Lambda, SNS e RDS em um projeto funcional vale mais do que certificação teórica.

**Consultorias e agências premium:** cobram R$15k–R$40k para entregar projetos exatamente desse porte. Seu portfólio prova que você consegue.

---

### Nível esperado após conclusão

| Posição | Probabilidade com projeto bem feito |
|---|---|
| Estágio | 100% — projeto muito acima do exigido |
| Júnior | 95% — projeto supera a maioria dos candidatos júnior |
| Pleno | 60–70% — depende de como você apresenta e defende as decisões técnicas |

O salto para pleno acontece na entrevista técnica, não no portfólio. O projeto abre a porta; você precisa explicar **por que** escolheu cada tecnologia, quais trade-offs considerou e o que faria diferente.

---

### O que faltaria para ser candidato forte de verdade?

**Obrigatório:**
- Testes automatizados visíveis no repositório. Sem isso, desenvolvedor sênior na entrevista descarta automaticamente.
- Deploy funcionando com URL real. O recrutador precisa abrir no celular e ver o app rodando.
- Commits com mensagens convencionais e histórico real de 30 dias, não um único commit gigante.
- README com seção "Decisões técnicas e trade-offs" — por que PostgreSQL em vez de DynamoDB? Por que Fastify? Por que Firebase só para realtime?

**Diferencial:**
- Vídeo de 2–3 minutos no README mostrando o app funcionando (gravado com Loom ou QuickTime).
- Números reais: "grava corrida em <300ms", "análise IA entregue em média 4.2s", "suporta 50 corridas simultâneas no Firebase sem degradação".
- Post no LinkedIn documentando os desafios técnicos reais que você enfrentou, não apenas o resultado final.

---

### Bullets ATS-friendly para o currículo

```
• Desenvolveu aplicativo de corrida cross-platform (iOS/Android) com React Native + Expo,
  implementando rastreamento GPS em tempo real com cálculo de pace e elevação via Haversine formula

• Integrou Firebase Realtime Database para corridas em grupo com posições ao vivo de até 10
  participantes simultâneos, com latência média de 200ms

• Construiu pipeline de análise pós-corrida com BullMQ workers e Claude API (Anthropic),
  gerando feedback personalizado automaticamente após cada atividade

• Implementou sistema de assinaturas recorrentes com Stripe (webhooks, planos mensais/anuais,
  portal de gestão), com zero erros de pagamento duplicado em ambiente de testes

• Modelou banco de dados PostgreSQL com 12 entidades, gerenciado via Prisma ORM com migrations
  versionadas, incluindo dados geoespaciais de rotas e analytics de frequência cardíaca

• Deployou infraestrutura completa em AWS (S3, SNS, Lambda) com CI/CD via GitHub Actions,
  reduzindo tempo de deploy de 0 a produção para menos de 4 minutos
```

---

### Como apresentar no GitHub — seções obrigatórias do README

```markdown
# RunTrack

[GIF de 30s mostrando corrida ao vivo + análise IA]

## Demo
[Link do app publicado via Expo Go ou TestFlight]

## Funcionalidades
[Lista visual com ícones, 2 colunas]

## Arquitetura
[Diagrama ASCII ou Mermaid]

## Stack
[Tabela: camada, tecnologia, motivo]

## Por que essas decisões técnicas?
- Por que Firebase para realtime e não WebSocket puro?
- Por que PostgreSQL e não DynamoDB?
- Por que BullMQ para workers e não cron jobs simples?

## Como rodar localmente
[Passo a passo reproduzível em <5 minutos]

## O que eu faria diferente
[Seção honesta sobre limitações e melhorias — prova maturidade]

## Próximos passos
[Roadmap realista]
```

---

*Documento gerado para uso como guia de execução do projeto RunTrack. Atualizado para stack 2026.*
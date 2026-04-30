# PaceApp

Base inicial do projeto de corrida full stack, criada a partir do plano de execucao.

## Estrutura inicial

- `apps/mobile`: app React Native com Expo
- `apps/api`: API Node.js com Fastify + TypeScript
- `packages/shared-types`: tipos compartilhados
- `infrastructure/docker`: stack local com PostgreSQL e Redis
- `infrastructure/terraform`: ponto de partida para IaC

## Como rodar localmente

1. Instale dependencias:

```bash
npm install
```

2. Copie variaveis de ambiente:

```bash
cp .env.example .env
```

3. Suba banco e redis:

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

4. Rode API e app mobile:

```bash
npm run dev
```

## Comandos uteis

- `npm run typecheck`
- `npm run build`
- `npm --workspace @paceapp/api run prisma:generate`
- `npm --workspace @paceapp/api run prisma:migrate`

### Prisma Studio (ver dados salvos)

No monorepo, rode Prisma pelo workspace da API:

```bash
npm --workspace @paceapp/api exec prisma studio
```

Com schema explicito:

```bash
npm --workspace @paceapp/api exec prisma studio --schema prisma/schema.prisma
```

Para atualizar schema a partir do banco (`db pull`):

```bash
npm --workspace @paceapp/api exec prisma db pull --schema prisma/schema.prisma
```

Se aparecer `sh: prisma: command not found`, significa que o comando foi executado fora do workspace da API. Use os comandos acima (ou entre em `apps/api` antes de usar `npx prisma ...`).

## Autenticacao (Dia 3)

A API expoe:

- `POST /auth/register` — cadastro (email, senha, nome)
- `POST /auth/login` — login
- `POST /auth/refresh` — novo access token (body: `refreshToken`)
- `POST /auth/logout` — invalida refresh token (body: `refreshToken`)
- `GET /auth/me` — perfil (header `Authorization: Bearer <accessToken>`)

No `.env` da raiz, defina `JWT_SECRET` com pelo menos 16 caracteres (veja `.env.example`).

### Testar com curl

Com a API em `http://localhost:3333`:

```bash
# Cadastro
curl -s -X POST http://localhost:3333/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"teste@exemplo.com","password":"senha1234","name":"Teste"}'

# Login
curl -s -X POST http://localhost:3333/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"teste@exemplo.com","password":"senha1234"}'

# Me (substitua ACCESS_TOKEN)
curl -s http://localhost:3333/auth/me \
  -H "Authorization: Bearer ACCESS_TOKEN"

# Refresh (substitua REFRESH_TOKEN)
curl -s -X POST http://localhost:3333/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"REFRESH_TOKEN"}'
```

Documentacao OpenAPI: `http://localhost:3333/docs`

## GPS e distancia (Dia 4)

- `apps/mobile/hooks/useGPS.ts`: `expo-location` com `watchPositionAsync`, acumula distância com Haversine.
- `apps/mobile/utils/haversine.ts`: fórmula de Haversine e soma ao longo de uma polilinha.
- `apps/mobile/providers/ActiveRunSessionProvider.tsx`: **uma única instância** de GPS (e timer da corrida) montada na raiz; trocar entre as abas **Corrida** e **GPS demo** não interrompe o rastreamento nem o cronómetro.

No app, use **Iniciar rastreamento** (permissão de localização) e mova-se ao ar livre para ver a distância subir.

## Corrida ativa (Dia 5)

- `apps/mobile/stores/activeRunStore.ts`: Zustand com `idle` / `running` / `paused`, tempo (`elapsedSeconds`) e distância espelhada do GPS.
- `apps/mobile/hooks/useRunTimer.ts`: incrementa o tempo a cada 1s enquanto `running`.
- `apps/mobile/utils/pace.ts`: pace médio (min/km) e formatação do timer.
- Aba **Corrida** no app: timer grande, distância, pace médio, Iniciar / Pausar / Retomar / Encerrar (GPS pausa junto no “Pausar”).

## Mapa ao vivo (Dia 6)

- `react-native-maps` no mobile para renderizar a rota em tempo real.
- `apps/mobile/screens/ActiveRunScreen.tsx` desenha a `Polyline` com os pontos de `gps.points` da sessão ativa.
- O mapa usa a **mesma sessão de GPS** do `ActiveRunSessionProvider` (sem segundo `watchPositionAsync`).

## Persistencia da corrida (Dia 7)

- API: `POST /runs` (autenticado) em `apps/api/src/modules/runs/runs.routes.ts`.
- Payload minimo: `startedAt`, `finishedAt`, `durationSeconds`, `distanceMeters`, `routePolyline`.
- Ao salvar, a API cria `Run` e incrementa `user.totalRuns` e `user.totalDistanceM`.
- Mobile: ao **Encerrar** em `apps/mobile/screens/ActiveRunScreen.tsx`, envia os dados para API e guarda o resumo da ultima corrida.
- Tela basica de detalhe: aba **Ultima** (`apps/mobile/screens/RunDetailScreen.tsx`).

## Splits por km (Dia 8)

- A API calcula automaticamente os splits por km no `POST /runs` usando os pontos do `routePolyline` (lat/lng/timestamp).
- Cada split completo de 1 km e salvo em `RunSplit` com `kmNumber`, `durationSec` e `paceSecPerKm`.
- O calculo usa interpolacao entre pontos de GPS para fechar o km mesmo quando a amostragem nao cai exatamente no marco de 1000m.

## Semana 2 (Dias 9-14)

### Dia 9 - Detalhe completo da corrida

- API: `GET /runs/latest`, `GET /runs/:id` e `GET /runs` (autenticados), retornando rota + splits.
- Mobile: `RunDetailScreen` agora mostra mapa da rota, tabela de splits e grafico de pace por km.

### Dia 10 - Altitude e elevacao

- GPS do mobile inclui `altitude` em cada ponto quando disponivel.
- API calcula `elevationGainM` automaticamente ao salvar corrida (`POST /runs`) quando o payload nao envia elevacao explicita.
- Tela de detalhe exibe elevacao acumulada.

### Dia 11 - Dashboard pessoal

- API: `GET /users/me/dashboard` com totais, corridas no mes e PRs de 5k/10k.
- Mobile: nova `DashboardScreen` consumindo esses dados.

### Dia 12 - Foto de perfil (S3 presigned URL)

- API: `POST /users/me/avatar-upload-url` gera URL assinada para upload e URL publica.
- API: `PATCH /users/me` atualiza `name`, `bio` e `avatarUrl`.
- Mobile: `ProfileScreen` com selecao de imagem e upload via presigned URL.

Variaveis esperadas na API para upload:

- `AWS_REGION`
- `AWS_S3_BUCKET`
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`

### Dia 13 - Perfil publico

- API: `GET /users/:id` e `GET /users/:id/runs`.
- Mobile: `PublicProfileScreen` para buscar e visualizar perfil/corridas publicas por `userId`.

### Dia 14 - Modo offline e sync

- Mobile: corridas que falham no `POST /runs` sao enfileiradas localmente (`AsyncStorage`).
- Mobile: sincronizacao automatica da fila pendente quando a conexao volta (via NetInfo).

## Semana 3 (Dias 15-21)

### Dia 15 - Follows + busca de usuarios

- API: `POST /social/follow/:userId`, `DELETE /social/follow/:userId`, `GET /social/search?q=`.
- Mobile: `SocialScreen` com busca e botoes de seguir/deixar de seguir.

### Dia 16 - Feed social com cursor

- API: `GET /social/feed` com `cursor` (baseado em `createdAt`) e `limit`.
- Mobile: feed paginado com "Carregar mais".

### Dia 17 - Worker BullMQ

- API cria job de analise ao salvar corrida (`POST /runs`).
- Fallback: se fila nao estiver disponivel, rota de IA consegue processar de forma direta.
- Worker: `npm --workspace @paceapp/api run worker:analysis`.

### Dia 18 - Integracao Claude

- Servico de analise usa Claude quando `CLAUDE_API_KEY` estiver definido.
- Sem chave, usa fallback local para nao quebrar fluxo.
- Endpoints: `POST /ai/analyze/:runId` e `GET /ai/analysis/:runId`.

### Dia 19 - Push quando analise pronta

- API: `POST /notifications/register-device` para registrar token Expo por usuario.
- Worker/IA tenta publicar evento em SNS quando a analise conclui.
- Mobile registra token com `expo-notifications` (best-effort).

### Dia 20 - Stripe subscription

- API: `POST /billing/checkout`, `POST /billing/webhook`, `GET /billing/me-subscription`.
- Atualiza assinatura e role do usuario para `PREMIUM` quando checkout completa.

### Dia 21 - Upgrade e bloqueio para free

- Mobile: `UpgradeScreen` para iniciar checkout.
- `RunDetailScreen` bloqueia acao de "Análise IA" para usuarios free.

Variaveis esperadas para Semana 3:

- IA: `CLAUDE_API_KEY`, `CLAUDE_MODEL` (opcional)
- Fila: `REDIS_URL`
- Push SNS: `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SNS_TOPIC_ARN`
- Stripe: `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_SUCCESS_URL`, `STRIPE_CANCEL_URL`, `STRIPE_WEBHOOK_SECRET`

### Variaveis no mobile para salvar corrida

Defina no ambiente do Expo:

- `EXPO_PUBLIC_API_URL` (ex.: `http://localhost:3333`)

### Login no app (sem token manual)

- Aba **Conta** no mobile (`apps/mobile/screens/AuthScreen.tsx`) faz login com email/senha.
- Sessao (access + refresh token) fica salva localmente via AsyncStorage.
- Ao encerrar corrida, o app valida/renova token automaticamente antes de chamar `POST /runs`.

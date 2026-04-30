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

### Variaveis no mobile para salvar corrida

Defina no ambiente do Expo:

- `EXPO_PUBLIC_API_URL` (ex.: `http://localhost:3333`)

### Login no app (sem token manual)

- Aba **Conta** no mobile (`apps/mobile/screens/AuthScreen.tsx`) faz login com email/senha.
- Sessao (access + refresh token) fica salva localmente via AsyncStorage.
- Ao encerrar corrida, o app valida/renova token automaticamente antes de chamar `POST /runs`.

# PaceApp

Base inicial do projeto de corrida full stack, criada a partir do plano de execucao.

## Estrutura inicial

- `apps/mobile`: app React Native com Expo Router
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

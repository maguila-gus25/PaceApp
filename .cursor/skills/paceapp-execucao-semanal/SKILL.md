---
name: paceapp-execucao-semanal
description: Executa os dias do plano do PaceApp com foco em entrega incremental, validacao tecnica e alinhamento de documentacao. Use quando implementar qualquer dia/semanas do arquivo de plano, revisar status de execucao, ou preparar commit de fechamento.
disable-model-invocation: true
---

# PaceApp Execucao Semanal

## Objetivo

Implementar cada dia do plano com previsibilidade, sem regressao e sem repetir erros de setup/documentacao.

## Fluxo padrao (sempre seguir)

1. Ler o dia-alvo no plano e extrair entregaveis objetivos.
2. Confirmar estado atual do codigo (arquivos e dependencias ja existentes).
3. Implementar em passos pequenos.
4. Validar tecnicamente.
5. Atualizar documentacao/plano para refletir o estado final real.
6. Preparar commit apenas quando solicitado.

## Regras de execucao

### 1) Nao trocar stack base sem gatilho claro
- Evitar mudancas de tecnologia (ex.: mapa, auth, storage) no meio da semana sem exigencia explicita.
- Se o usuario pedir troca de stack, explicar impacto de setup e confirmar caminho.

### 2) Primeiro estabilidade, depois sofisticacao
- Priorizar caminho que funciona no ambiente atual do projeto.
- Evitar introduzir dependencia nativa com alto atrito se houver alternativa mais simples.

### 3) Rede e autenticacao com resiliencia
- Toda chamada critica deve ter timeout.
- Erros para usuario devem indicar causa provavel (URL API, sessao expirada, etc.).
- Evitar dependencia de token manual quando houver fluxo de login/refresh.

### 4) Sessao unica para corrida ativa
- Timer + GPS + mapa devem consumir a mesma sessao ativa.
- Nao criar segundo watcher de GPS em tela paralela.

### 5) Fechamento de etapa obrigatorio
- Rodar `npm run typecheck`.
- Corrigir lints dos arquivos alterados.
- Revisar `README.md`, `.env.example` e plano para consistencia.
- Remover configuracoes/dependencias obsoletas.

## Checklist de validacao por dia

Copiar e preencher:

```md
Dia X - Checklist
- [ ] Requisito funcional principal implementado
- [ ] Fluxo feliz testado
- [ ] Erros comuns cobertos (rede/permissao/sessao)
- [ ] Typecheck ok
- [ ] Lints dos arquivos alterados ok
- [ ] README/plano atualizados
- [ ] Sem variaveis/dependencias obsoletas
```

## Formato de status para o usuario

Quando reportar progresso, usar:

```md
Status do Dia X
- Concluido:
- Pendente:
- Riscos/Dependencias manuais:
- Proximo passo sugerido:
```

## Anti-padroes (nao repetir)

- Adicionar stack nativa sem validar impacto no ambiente local.
- Deixar tokens/vars obsoletos em `.env.example`.
- Atualizar plano para um caminho e implementar outro.
- Considerar dia concluido sem typecheck/lint.

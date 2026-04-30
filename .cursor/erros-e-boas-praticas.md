# Erros Cometidos e Boas Praticas (PaceApp)

Este documento registra erros que aconteceram na Semana 1 e define praticas para evitar repeticao nas proximas entregas.

## 1) Mapa: mudanca de stack sem validar impacto

### Erro
- Mudanca de `react-native-maps` para Mapbox no meio da execucao sem validar custo de setup nativo (dev build, token de download, app config e ambiente local).

### Impacto
- Bloqueio de execucao no Android/iOS.
- Perda de tempo com setup local em vez de entrega de funcionalidade.

### Regra de prevencao
- Antes de trocar tecnologia base (mapa, auth, storage, nav), validar:
  - complexidade de setup local,
  - custo financeiro/operacional,
  - compatibilidade com Expo Go vs Dev Build,
  - ganho real para o objetivo da semana.
- Se o requisito nao for obrigatorio, priorizar caminho mais simples e estavel.

## 2) Configuracao de ambiente confusa

### Erro
- Variaveis de ambiente mudaram durante o fluxo e mensagens de erro nao apontavam claramente a causa.

### Impacto
- Login/tracking pareciam "travados" quando o problema era URL da API ou timeout de rede.

### Regra de prevencao
- Toda feature com rede deve ter:
  - timeout explicito,
  - erro amigavel para usuario,
  - fallback/descoberta de URL local quando possivel.
- Manter `.env.example` enxuto e alinhado com o estado atual do app.

## 3) Mudancas amplas sem checklist final

### Erro
- Alteracoes em varios arquivos sem checklist de fechamento antes de considerar a etapa finalizada.

### Impacto
- Residuos de configuracao/documentacao da abordagem anterior.

### Regra de prevencao
- Fechamento obrigatorio de etapa:
  1. Typecheck/lint verde.
  2. Documentacao atualizada.
  3. Remocao de dependencias/arquivos nao usados.
  4. Revisao do plano para refletir o que ficou implementado.

## 4) Dependencia de passos manuais nao explicitados

### Erro
- Parte dos bloqueios dependia de setup local (Android SDK/ADB), mas isso so ficou claro depois.

### Impacto
- Tentativas repetidas de correcoes no codigo para problema de ambiente.

### Regra de prevencao
- Quando houver dependencia de ambiente local:
  - marcar explicitamente como "passo manual do usuario",
  - separar "o que o agente faz" vs "o que precisa ser feito na maquina".

## Checklist rapido para cada novo dia

- [ ] Confirmar objetivo do dia no plano.
- [ ] Implementar em incrementos pequenos e verificaveis.
- [ ] Rodar typecheck/lint apos mudancas substantivas.
- [ ] Atualizar README/plano apenas com o estado final decidido.
- [ ] Revisar `.env.example` e remover variaveis obsoletas.
- [ ] Evitar introduzir stack nova sem validacao de custo/risco.

# Security Policy

> 🇧🇷 Versão em português abaixo → [Ver em português](#politica-de-seguranca)

## Supported versions

PaceApp is a portfolio project under active, iterative development. Only the latest
state of the `main` branch is supported and maintained.

| Version | Supported |
|---------|-----------|
| `main` (latest) | ✅ |
| older commits / tags | ❌ |

## Reporting a vulnerability

**Please do not open a public issue for security vulnerabilities.**

Report privately through GitHub's built-in **Private vulnerability reporting**:

1. Go to the **Security** tab of this repository.
2. Click **Report a vulnerability**.
3. Describe the issue with as much detail as possible.

Please include, when possible:

- A clear description of the vulnerability and its impact.
- Steps to reproduce (proof of concept, affected endpoint/screen, etc.).
- Any suggested fix or mitigation.

I aim to acknowledge reports within a reasonable timeframe and will keep you updated on
the progress toward a fix. Responsible disclosure is greatly appreciated.

## Scope & notes

- Secrets are loaded exclusively from environment variables (`.env`) and are never committed.
- This is a learning/portfolio project and is **not** intended for production use as-is;
  deploy at your own risk and always use your own credentials and least-privilege access.

---
---

## Política de Segurança
<a name="politica-de-seguranca"></a>

### Versões suportadas

O PaceApp é um projeto de portfólio em desenvolvimento contínuo. Apenas o estado mais
recente da branch `main` é suportado e mantido.

| Versão | Suportada |
|--------|-----------|
| `main` (mais recente) | ✅ |
| commits / tags antigos | ❌ |

### Como reportar uma vulnerabilidade

**Por favor, não abra uma issue pública para vulnerabilidades de segurança.**

Reporte de forma privada usando o **Private vulnerability reporting** do próprio GitHub:

1. Acesse a aba **Security** deste repositório.
2. Clique em **Report a vulnerability**.
3. Descreva o problema com o máximo de detalhes possível.

Inclua, sempre que possível:

- Uma descrição clara da vulnerabilidade e do impacto.
- Passos para reproduzir (prova de conceito, endpoint/tela afetada, etc.).
- Sugestão de correção ou mitigação, se houver.

Vou procurar responder em um prazo razoável e manter você informado sobre o andamento da
correção. Divulgação responsável é muito bem-vinda.

### Escopo e observações

- Os segredos vêm exclusivamente de variáveis de ambiente (`.env`) e nunca são versionados.
- Este é um projeto de estudo/portfólio e **não** se destina a uso em produção como está;
  faça o deploy por sua conta e risco, sempre com suas próprias credenciais e acesso mínimo.

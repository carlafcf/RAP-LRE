# RAP-LRE — Repositório de Aulas de Robótica

Sistema web para professores de robótica **cadastrarem**, **gerarem com IA** e **escolherem** aulas de robótica para ministrar em suas escolas.

## Funcionalidades

| Funcionalidade | Situação |
| --- | --- |
| Catálogo de aulas com busca (tema, kit, palavra-chave) e filtro por etapa de ensino | ✅ |
| Página de detalhe da aula (objetivos, materiais, roteiro, avaliação) | ✅ |
| Cadastro manual de aulas | ✅ |
| Geração de aulas com IA (Claude, da Anthropic) | ✅ |
| Login de professores | 🔜 |
| Professor escolher aulas para ministrar na sua escola (modelo `Selecao`) | 🔜 |
| Edição e revisão de aulas geradas por IA | 🔜 |

## Perfis de uso

- **Professor autor**: cadastra aulas manualmente ou pede para a IA gerar uma aula a partir de um tema, etapa de ensino, duração e kit disponível.
- **Professor usuário**: navega pelo catálogo e escolhe aulas para ministrar na sua escola.

## Tecnologias

- [Next.js](https://nextjs.org/) (App Router, TypeScript) + Tailwind CSS
- PostgreSQL com [Prisma](https://www.prisma.io/)
- [Claude](https://docs.claude.com/) via `@anthropic-ai/sdk`, com saída estruturada validada por Zod

## Estrutura

```
prisma/
  schema.prisma        Modelo de dados: Professor, Aula, Selecao
  migrations/          Migrações do banco
  seed.ts              Aula de exemplo
src/
  app/
    page.tsx           Página inicial
    aulas/
      page.tsx         Catálogo com busca e filtros
      [id]/page.tsx    Detalhe da aula
      nova/            Cadastro manual
      gerar/           Geração com IA
      actions.ts       Server Actions (cadastrar e gerar)
  lib/
    aulas.ts           Esquema (Zod) e rótulos de uma aula
    ia.ts              Integração com o Claude
    db.ts              Cliente Prisma
```

## Como rodar localmente

Pré-requisitos: Node.js 20+ e um PostgreSQL acessível.

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie o arquivo de exemplo e preencha `DATABASE_URL` e `ANTHROPIC_API_KEY`:
   ```bash
   cp .env.example .env
   ```
3. Crie as tabelas e (opcionalmente) a aula de exemplo:
   ```bash
   npm run db:migrate
   ```
   ```bash
   npm run db:seed
   ```
4. Inicie o servidor de desenvolvimento e acesse http://localhost:3000:
   ```bash
   npm run dev
   ```

## Geração de aulas com IA

Em **Gerar com IA**, o professor informa o tema, a etapa de ensino, a duração, o kit disponível e observações. O sistema chama o modelo `claude-opus-5-5`, que devolve uma aula no mesmo formato do cadastro manual (título, resumo, objetivos, materiais, roteiro, avaliação e palavras-chave). A aula é salva com origem **IA** e exibida com um aviso para o professor revisá-la antes de ministrar.

A chamada usa o fallback de servidor da API: se o modelo recusar o pedido, a API tenta automaticamente um modelo alternativo.

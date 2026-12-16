# RAP-LRE — Repositório de Aulas de Robótica

Sistema web para professores de robótica **cadastrarem**, **gerarem com IA** e **escolherem** aulas de robótica para ministrar em suas escolas.

## Plano de aula

Campos marcados com * são obrigatórios.

1. Título *
2. Objetivo
3. Contextualização
4. Descrição da atividade que o robô vai realizar
5. Disciplinas e/ou conteúdos relacionados (uma aula pode ter várias)
6. Fotos do robô
7. Manual de montagem (link ou arquivo)
8. Kit(s) ou controlador utilizado (ex.: "Raspberry Pi com Arduino", "LEGO SPIKE")
9. Linguagem de programação
10. Código (link ou arquivo)
11. Imagens da realização da atividade
12. Vídeos da atividade (links do YouTube, exibidos na página da aula)
13. Componentes do robô (ex.: "2 motores", "1 sensor de cor")
14. Materiais da atividade (ex.: "10 blocos coloridos", "1 caixa grande")
15. Ano(s) escolar(es), duração, alunos por kit e competições
16. Dificuldade da montagem e dificuldade da programação (fácil, médio ou difícil; avaliadas separadamente)
17. Crédito: aula, vídeo ou material em que a aula se baseou (texto e link opcional)

### Cadastro passo a passo

A tela **Cadastrar aula** é um assistente em 6 etapas (a ideia, disciplinas, o robô, programação, a atividade, revisar e publicar), com dicas em cada etapa, envio de fotos por arrastar e soltar e um medidor de quanto a aula está completa. Ao entrar em **Cadastrar aula** o formulário começa vazio. Para continuar depois, o botão **💾 Salvar rascunho** guarda a aula no servidor (só o autor vê; abre em qualquer aparelho). Os rascunhos aparecem em **Cadastrar aula** e em **Minhas aulas**, com opções de continuar ou apagar, e somem quando a aula é publicada. Ao sair da tela com alterações não salvas, o sistema pergunta antes. O mesmo assistente é usado para revisar o rascunho gerado pela IA.

### Lógica do robô e código com IA

Na etapa **Programação**, o professor que sabe a lógica mas não a sintaxe explica com as próprias palavras o que o robô faz (ex.: "se o sensor 1 for apertado, vira à direita; se os dois forem apertados, anda para frente").

O botão **✨ Gerar código com IA** escreve o programa na linguagem escolhida a partir dessa explicação (com portas como constantes e comentários em português; para linguagens de blocos, o passo a passo dos blocos). O código fica editável, aparece na aula com botão "Copiar código" e com o aviso "gerado com IA, teste antes da aula" até o autor marcar que testou. A lógica e o código também vão para o PDF. Requer `ANTHROPIC_API_KEY`. Aulas salvas com a versão anterior (regras "Quando... então...") têm as regras convertidas em texto.

**Vídeos:** aceitamos apenas links do YouTube (vídeos e Shorts; podem ser "não listados"). Assim não pagamos armazenamento e banda de vídeo, o YouTube cuida da conversão e da reprodução em qualquer conexão, e o professor controla a privacidade do vídeo. O player usa `youtube-nocookie.com`.

## Primeiro acesso

Depois de entrar pela primeira vez (com Google ou e-mail), o professor informa:

1. **Estado e cidade** (lista oficial de municípios do IBGE, em `public/municipios/`).
2. **Interesses** (opcional): as disciplinas de que tem mais interesse em ver aulas de robótica. A página inicial mostra a seção **Para você** com aulas dessas disciplinas.

Enquanto não concluir esse passo, as páginas que exigem login levam para a tela de boas-vindas. Os dados podem ser alterados depois em **Meu perfil** (clique no nome, no menu).

## Tela de entrada

A tela de login tem um painel com fotos de alunos em aulas de robótica, que trocam sozinhas. O administrador gerencia as fotos (envio, legenda, ordem) em **Administração → Fotos da tela de entrada**. Sem fotos cadastradas, aparece uma ilustração. Use apenas imagens com autorização de uso de imagem dos alunos e responsáveis.

## Página inicial e busca

A página inicial tem uma busca por **nome, disciplina, autor, equipamento e linguagem de programação** e mostra planos de aula em seções:

- **Recomendadas para você** (ou **Em destaque**, para quem não entrou)
- **Executadas em <seu estado>**
- **Recém-chegadas**

Todo plano de aula pode receber **Gostei** e **Já executei** (um de cada por professor).

### Priorização dos planos de aula

`pontuação = (engajamento + completude + novidade) × interesse` — regras em `src/lib/vitrine.ts` (`PESOS`):

| Fator | Regra |
| --- | --- |
| Execução | vale 3 (mostra que a aula funcionou em sala); vale o dobro se o professor que executou é do mesmo estado de quem está vendo |
| Curtida | vale 1 |
| Tempo | execuções e curtidas perdem metade do peso a cada 45 dias |
| Completude | +0,5 para cada item: foto do robô, manual, código, foto da atividade, vídeo |
| Novidade | aula nova ganha até +4, que some em 21 dias |
| Interesse | ×1,5 se a aula é de uma disciplina de interesse de quem está vendo |

No catálogo também dá para ordenar por mais executadas, mais curtidas ou mais recentes.

## Página da aula, professores e comentários

- **Página do professor** (`/professores/<id>`): clicar no nome do autor abre os planos de aula dele, com estatísticas, busca e filtros (disciplina, equipamento, linguagem) e ordenação (padrão: mais executadas). O menu tem o atalho **Minhas aulas**.
- **Compartilhar**: WhatsApp, e-mail ou copiar o link.
- **Comentários**: qualquer professor logado comenta e responde. As respostas ficam na conversa do comentário principal (um nível), com menção `@nome` ao responder uma resposta. O autor do comentário ou um moderador pode removê-lo.
- **Avisos**: o autor da aula é avisado de comentários novos, e quem comentou é avisado de respostas. Os avisos são agrupados por aula ("Carla e Joana comentaram em ..."), aparecem num alerta no topo da página inicial e no sino do menu (`/avisos`), e somem ao abrir a aula ou ao marcar como lidos.

## Editar, excluir e bloquear aulas

- **Editar:** o autor usa o mesmo passo a passo do cadastro, já preenchido (botão "Editar" na página da aula).
- **Excluir:** o autor ou um administrador exclui a aula (com fotos, comentários e curtidas).
- **Bloquear:** só administradores, informando o motivo. A aula some do catálogo, da página inicial e da busca, e o link direto mostra "não encontrada" para os outros professores. O autor continua vendo a aula (com o selo "Bloqueada").
- **Aviso ao autor:** ele recebe um aviso, e a aula bloqueada fica num quadro no topo da página inicial dele até ser resolvida.
- **Conversa:** na página da aula bloqueada há uma conversa privada entre o autor e os administradores. Mensagens do autor avisam todos os admins; mensagens de um admin avisam o autor.
- **Desbloquear:** o administrador desbloqueia (com uma mensagem opcional), o autor é avisado e a aula volta a aparecer. A conversa fica guardada como histórico.
- Em **Administração**, a seção "Aulas bloqueadas" lista todas, com atalho para a conversa.

## Pastas (aulas salvas)

- O botão 🔖 **Salvar** (nos cartões e na página da aula) abre as pastas do professor para marcar/desmarcar, e permite criar uma pasta nova ali mesmo. Todo professor começa com a pasta **Favoritos**.
- **Minhas pastas** (menu da conta) lista as pastas com capa; cada pasta mostra suas aulas numeradas (Aula 1, 2, 3…), com opções de renomear, excluir a pasta e remover aulas dela.
- **Reordenar aulas:** na pasta, o botão "↕️ Reordenar aulas" permite arrastar as aulas ou usar as setas ↑ ↓ para montar a sequência que será usada com a turma. Aulas novas entram no fim.
- Se uma aula salva for **bloqueada**, quem a salvou recebe um aviso e ela aparece na pasta como "indisponível"; se for **desbloqueada**, recebe outro aviso. Se for **excluída**, o aviso informa o título e a aula sai das pastas.
- **Pública ou privada:** ao criar, o professor escolhe (o padrão é pública) e pode mudar depois na página da pasta. Pastas públicas aparecem no perfil do professor, podem ser abertas por qualquer pessoa (mesmo sem login) e têm botões de compartilhar (WhatsApp, e-mail, copiar link). Pastas privadas só o dono vê. A pasta **Favoritos** criada automaticamente e as pastas que já existiam antes dessa opção começam privadas.
- O menu do topo agrupa os links pessoais (Minhas aulas, Minhas pastas, Quem eu sigo, Minhas propostas, Meu perfil, Sair) no menu da conta.

## Conta, termos e e-mails

- **Esqueci minha senha:** link na tela de entrada; o professor recebe por e-mail um link (válido por 1 hora) para criar uma nova senha. Ao trocar, as sessões em outros aparelhos são encerradas.
- **Termos de uso e privacidade** (`/termos`, link no rodapé): todo professor aceita no primeiro acesso (e quem já tinha conta, no próximo acesso). Ao publicar fotos ou vídeos, o autor confirma ter autorização de uso de imagem (ou que não aparecem rostos de alunos). *O texto dos termos é um modelo: vale a revisão de um profissional de direito antes do uso oficial.* Ao aceitar, o professor recebe um e-mail de confirmação com a data e hora do aceite, a versão e o resumo dos termos, para ficar registrado.
- **Resumo semanal por e-mail:** toda segunda às 8h (Brasília), cada professor recebe até 5 aulas que valem a pena ver — escolhidas pela mesma priorização da página inicial, sem as que ele já executou, salvou ou escreveu — e o número de avisos novos. Dá para desligar em **Meu perfil** ou pelo link no próprio e-mail. O admin pode receber o seu na hora pelo painel.
- E-mails são enviados pelo [Resend](https://resend.com) (`RESEND_API_KEY`, `EMAIL_REMETENTE` com domínio verificado). Sem a chave, aparecem só no log do servidor. O envio semanal é uma tarefa agendada da Vercel (`vercel.json` → `crons`), protegida por `CRON_SECRET`.

## Denúncias, PDF e adaptações

- **Denunciar:** na página da aula, qualquer professor (menos o autor) envia uma denúncia com motivo. Os admins são avisados e veem a fila em **Administração → Denúncias**. Ao bloquear a aula, as denúncias dela viram "procedentes"; o admin também pode descartá-las. Quem denunciou é avisado da análise; o autor não sabe quem denunciou.
- **PDF:** botão "📄 PDF" na aula gera um PDF com o plano completo, fotos (PNG/JPEG) e links clicáveis.
- **Adaptar:** botão "🔁 Adaptar" cria uma cópia do plano, com fotos e vídeos, para o professor ajustar e publicar como aula própria. As fotos e vídeos copiados já têm a autorização de imagem dada pelo autor da original; só o que o professor acrescentar pede a confirmação dele. A adaptação mostra "Adaptada de <aula original>, de <autor>" com link para a original; a original lista suas adaptações; o autor original é avisado. Se a original for excluída, a adaptação mantém o título e o autor dela.

## Público, competições e busca

- **Para quem é a aula:** no primeiro passo do cadastro, o professor marca os **anos escolares** (Ed. Infantil ao 3º ano do Médio, Técnico e EJA), a **duração** (com atalhos de 50, 100 e 150 min) e quantos **alunos por kit**. O cartão da aula mostra o resumo ("6º ao 7º ano EF · 50 min").
- **Competições:** a aula pode indicar que prepara para OBR, TJR, FIRST LEGO League, FIRST Tech Challenge, FIRST Robotics Competition, RoboCupJunior e WRO (selo 🏆 no cartão; lista em `src/lib/competicoes.ts`).
- **Filtros novos no catálogo:** ano escolar, duração máxima e competição.
- **Busca sem acentos no texto todo:** "semaforo" encontra "Semáforo"; a busca procura cada palavra no título, objetivo, contextualização, descrição, kits, materiais e linguagem (extensão `unaccent` do PostgreSQL, criada pela migração).

## Relatos, seguir professores e prévia no WhatsApp

- **Relato de execução:** quem marcou "Já apliquei" pode contar como foi: ano da turma, tempo real, dificuldade (mais fácil / na medida / mais difícil) e um texto. A aula mostra um resumo (tempo médio x previsto, dificuldade, anos) e a lista de relatos; o autor é avisado.
- **Seguir professor:** botão "+ Seguir" na página do professor. Quem segue é avisado das aulas novas e ganha a seção **De quem você segue** na página inicial; o professor é avisado dos novos seguidores. A página **Quem eu sigo** (`/seguindo`, no menu da conta e no contador "seguindo" do próprio perfil) lista os professores seguidos, com botão para deixar de seguir.
- **Prévia ao compartilhar:** links de aulas e professores geram título, descrição e imagem (1200×630, com a foto do robô) no WhatsApp e redes sociais. Aulas bloqueadas não expõem conteúdo.

## Adaptar com IA

Na tela **Adaptar**, o painel "✨ Adaptar com IA" reescreve a aula para outra realidade (outro kit, outro ano, menos tempo, sem internet etc.). O resultado vira o rascunho do passo a passo, com crédito à original, para o professor revisar antes de publicar. Requer `ANTHROPIC_API_KEY`.

## Painel de impacto e dados (admin)

- **Administração → 📊 Painel de impacto** (`/admin/impacto`): totais, mapa do Brasil por estado (professores, aulas ou execuções, com tabela), gráficos dos últimos 12 meses e rankings de disciplinas, kits, linguagens, anos e competições. Bom para relatórios, artigos e editais.
- **Exportar CSV anônimo:** aulas, execuções/relatos e professores, separados por ";" (abre no Excel em português). Sem nomes, e-mails, cidades ou textos livres; pessoas e aulas aparecem com códigos estáveis que não revelam quem são, e datas só com mês.

## Seus dados (LGPD)

Em **Meu perfil → Seus dados**: **Baixar meus dados** (arquivo JSON com perfil, aulas, curtidas, execuções, relatos, comentários, pastas etc.) e **Excluir minha conta** (digitando EXCLUIR). O professor escolhe se as aulas dele continuam publicadas sem o nome ou se são excluídas; os comentários viram "comentário removido". O único administrador não pode excluir a própria conta.

**E-mail no perfil:** no primeiro acesso (e depois em **Meu perfil**) o professor escolhe se o e-mail aparece no perfil público, para outros professores tirarem dúvidas. O padrão é não mostrar.

## Perfis

| Perfil | Pode |
| --- | --- |
| **Professor** | Cadastrar aulas, gerar aulas com IA, propor disciplinas e conteúdos e acompanhar a decisão em **Minhas propostas** |
| **Moderador** | Tudo do professor + aprovar ou recusar propostas em **Moderação** |
| **Administrador** | Tudo do moderador + cadastrar/excluir disciplinas e conteúdos e definir o perfil dos usuários em **Administração** |

### Disciplinas, conteúdos e propostas

- Todo conteúdo pertence a uma disciplina (ex.: "Números inteiros" em Matemática).
- O administrador cadastra disciplinas e conteúdos, que ficam disponíveis na hora.
- Professores podem **propor** novos. A proposta fica **pendente** e não aparece no cadastro de aulas até um moderador aprová-la.
- A decisão (aprovada ou recusada, com o motivo) aparece em **Minhas propostas**, e o menu mostra um aviso com o número de decisões novas.

## Funcionalidades

| Funcionalidade | Situação |
| --- | --- |
| Login com e-mail e senha, e com Google | ✅ |
| Primeiro acesso: estado, cidade e interesses | ✅ |
| Página inicial com busca e seções priorizadas | ✅ |
| "Gostei" e "Já executei" nos planos de aula | ✅ |
| Página do professor com busca e filtros | ✅ |
| Compartilhar por WhatsApp, e-mail ou link | ✅ |
| Comentários com respostas e avisos para o autor | ✅ |
| Editar e excluir aulas | ✅ |
| Bloqueio de aulas pelo admin, com conversa e desbloqueio | ✅ |
| Pastas de aulas salvas, com avisos de bloqueio/exclusão | ✅ |
| Esqueci minha senha | ✅ |
| Denúncia de aulas | ✅ |
| Termos de uso e autorização de imagem | ✅ |
| PDF do plano de aula | ✅ |
| Adaptar aula de outro professor (com crédito e link à original) | ✅ |
| Resumo semanal por e-mail | ✅ |
| Fotos de alunos na tela de entrada, gerenciadas pelo admin | ✅ |
| Cadastro de plano de aula com fotos, manual e código | ✅ |
| Geração de rascunho de aula com IA (Claude), revisado pelo professor antes de salvar | ✅ |
| Catálogo com busca por nome, disciplina, autor, equipamento e linguagem | ✅ |
| Propostas de disciplinas/conteúdos com validação por moderadores | ✅ |
| Administração de disciplinas, conteúdos e perfis | ✅ |
| Professor escolher aulas para ministrar na sua escola (modelo `Selecao`) | 🔜 |

## Tecnologias

- [Next.js](https://nextjs.org/) (App Router, TypeScript) + Tailwind CSS
- PostgreSQL com [Prisma](https://www.prisma.io/)
- [Better Auth](https://www.better-auth.com/) para login (e-mail/senha e Google)
- [Vercel Blob](https://vercel.com/docs/vercel-blob) para fotos, manuais e códigos (em desenvolvimento, pasta local `uploads/`)
- [Claude](https://docs.claude.com/) via `@anthropic-ai/sdk`, com saída estruturada validada por Zod

## Estrutura

```
prisma/
  schema.prisma          Modelo de dados
  seed.ts                Disciplinas, conteúdos e uma aula de exemplo
  promover-admin.ts      Torna um usuário administrador
src/
  app/
    (site)/aulas/        Catálogo, detalhe, cadastro (nova) e geração com IA (gerar)
    (entrada)/entrar/    Login e criação de conta
    (entrada)/boas-vindas/ Primeiro acesso (estado, cidade, interesses)
    (site)/perfil/       Meu perfil
    (site)/propostas/    Propostas do professor e status
    (site)/moderacao/    Validação de propostas (moderadores e admin)
    (site)/admin/        Disciplinas, conteúdos e perfis (admin)
    api/auth/            Rotas do Better Auth
    api/upload/          Upload de arquivos
    api/arquivos/        Arquivos salvos localmente (desenvolvimento)
  components/            Formulário da aula, upload, menu, componentes de interface
  lib/
    auth.ts, sessao.ts   Login e permissões
    aulas.ts             Validação do plano de aula
    catalogo.ts          Regras de disciplinas, conteúdos e propostas
    ia.ts                Integração com o Claude
    armazenamento.ts     Armazenamento de arquivos
    db.ts                Cliente Prisma
```

## Publicar online (Vercel)

O projeto está pronto para a [Vercel](https://vercel.com): a cada publicação, o comando `vercel-build` cria/atualiza as tabelas do banco (`prisma migrate deploy`), cadastra as disciplinas iniciais se o banco estiver vazio e gera o site.

1. Entre na Vercel com a conta do GitHub e importe o repositório **RAP-LRE** (Add New → Project).
2. Na aba **Storage** do projeto, crie e conecte:
   - um banco **Neon** (Postgres) — cria `DATABASE_URL` e `DATABASE_URL_UNPOOLED`;
   - um **Blob** — cria `BLOB_READ_WRITE_TOKEN`.
3. Em **Settings → Environment Variables**, adicione:
   - `BETTER_AUTH_SECRET`: um texto aleatório e longo (ex.: gerado em https://generate-secret.vercel.app/32);
   - `ADMIN_EMAILS`: seu e-mail (vira administrador ao entrar com o Google);
   - `CRON_SECRET`: outro texto aleatório (protege o envio do resumo semanal);
   - `RESEND_API_KEY` e `EMAIL_REMETENTE`: para enviar e-mails (recuperação de senha e resumo semanal);
   - opcionais: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `ANTHROPIC_API_KEY`.
4. Em **Deployments**, clique em **Redeploy** para publicar com as configurações.

No Google Cloud, o URI de redirecionamento é `https://<seu-projeto>.vercel.app/api/auth/callback/google`.

## Como rodar localmente

Pré-requisitos: Node.js 20+ e um PostgreSQL acessível.

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie o arquivo de exemplo e preencha ao menos `DATABASE_URL` e `BETTER_AUTH_SECRET` (as outras variáveis são opcionais; veja os comentários no arquivo):
   ```bash
   cp .env.example .env
   ```
3. Crie as tabelas e os dados iniciais:
   ```bash
   npm run db:migrate
   ```
   ```bash
   npm run db:seed
   ```
4. Inicie o servidor e acesse http://localhost:3000:
   ```bash
   npm run dev
   ```
5. Crie sua conta pela tela **Entrar** e torne-se administrador (ou use `ADMIN_EMAILS` com login pelo Google):
   ```bash
   npm run admin -- seu-email@exemplo.com
   ```
   Depois, em **Administração**, defina quem é moderador.

### Login com Google (opcional)

Crie um "ID do cliente OAuth" (aplicativo da Web) em https://console.cloud.google.com/apis/credentials, com o URI de redirecionamento `http://localhost:3000/api/auth/callback/google` (em produção, troque pelo domínio do site). Preencha `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`. Sem essas variáveis, o botão "Entrar com Google" não aparece.

## Geração de aulas com IA

Em **Gerar com IA**, o professor informa o tema, o kit/controlador, a linguagem e observações. O modelo `claude-opus-5-5` preenche um rascunho do plano de aula (objetivo, contextualização, descrição da atividade, kits, linguagem, materiais e as disciplinas/conteúdos cadastrados que se relacionam). O professor revisa, adiciona fotos, manual e código, e salva. A aula fica marcada como criada com ajuda de IA.

Se o modelo recusar o pedido, a API tenta automaticamente um modelo alternativo (fallback de servidor).

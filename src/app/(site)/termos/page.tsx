import { RESUMO_TERMOS, VERSAO_TERMOS } from "@/lib/termos";

export const metadata = { title: "Termos de uso e privacidade · RAP-LRE" };

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-bold">{titulo}</h2>
      <div className="flex flex-col gap-2 leading-relaxed text-zinc-700 dark:text-zinc-300">{children}</div>
    </section>
  );
}

export default function TermosPage() {
  const data = new Date(`${VERSAO_TERMOS}T12:00:00`).toLocaleDateString("pt-BR");
  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Termos de uso e política de privacidade</h1>
        <p className="text-sm text-zinc-500">Versão de {data}</p>
      </header>

      <div className="rounded-2xl bg-indigo-50 p-5 dark:bg-indigo-950/40">
        <h2 className="mb-2 font-bold">Resumo</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          {RESUMO_TERMOS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>

      <Secao titulo="1. O que é o RAP-LRE">
        <p>
          O RAP-LRE é um repositório de planos de aula de robótica feito para professores: permite cadastrar aulas,
          gerar rascunhos com ajuda de inteligência artificial, encontrar, salvar, comentar e adaptar aulas de outros
          professores. O uso é gratuito e voltado a fins educacionais.
        </p>
      </Secao>

      <Secao titulo="2. Sua conta">
        <p>
          Para publicar e interagir é preciso uma conta, criada com e-mail e senha ou com a conta Google. Você é
          responsável por manter sua senha em segredo e pelas ações feitas com sua conta. Informe dados verdadeiros.
        </p>
      </Secao>

      <Secao titulo="3. Conteúdo que você publica">
        <p>
          Você continua sendo o autor das aulas, textos, fotos e códigos que publica. Ao publicar, você autoriza que o
          RAP-LRE exiba esse conteúdo e que outros professores o usem em suas aulas e o adaptem, sempre indicando você
          como autor da aula original. Não publique conteúdo de terceiros sem permissão nem sem dar o crédito devido.
        </p>
        <p>
          Aulas geradas com ajuda de IA devem ser revisadas por você antes de publicar: você é responsável pelo que
          publica.
        </p>
      </Secao>

      <Secao titulo="4. Imagem de alunos">
        <p>
          Fotos e vídeos de crianças e adolescentes são protegidos pelo Estatuto da Criança e do Adolescente (ECA) e
          pela Lei Geral de Proteção de Dados (LGPD). Só publique imagens em que os alunos apareçam se você tiver a
          <strong> autorização de uso de imagem assinada pelos responsáveis</strong> (normalmente coletada pela
          escola). Na dúvida, prefira fotos que mostrem as mãos, o robô e a atividade, sem rostos. Ao publicar fotos ou
          vídeos, você confirma ter essa autorização.
        </p>
      </Secao>

      <Secao titulo="5. Moderação">
        <p>
          Qualquer professor pode denunciar uma aula. A administração pode bloquear aulas que descumpram estes termos —
          a aula deixa de aparecer para os outros, e o autor é avisado e pode conversar com a administração na página
          da aula — e pode excluir conteúdo ou contas em casos graves. Comentários ofensivos podem ser removidos.
        </p>
      </Secao>

      <Secao titulo="6. Dados pessoais (LGPD)">
        <p>Guardamos apenas o necessário para o site funcionar:</p>
        <ul className="list-disc pl-5">
          <li>nome, e-mail e foto da conta Google (se usar o Google);</li>
          <li>estado, cidade e disciplinas de interesse, para mostrar aulas relevantes;</li>
          <li>as aulas, comentários, curtidas, execuções, pastas e denúncias que você cria.</li>
        </ul>
        <p>
          Usamos esses dados para exibir seu conteúdo, personalizar a página inicial, enviar avisos e o resumo semanal
          por e-mail (que pode ser desligado em “Meu perfil” ou pelo link no próprio e-mail). Não vendemos seus dados.
          Seu nome e sua cidade aparecem junto das aulas e comentários que você publica; seu e-mail só aparece no seu perfil se você permitir (opção que pode ser mudada a qualquer momento em “Meu perfil”).
        </p>
        <p>
          Os dados ficam em serviços de hospedagem contratados para o funcionamento do site. Você pode pedir acesso,
          correção ou exclusão dos seus dados a qualquer momento entrando em contato com a administração.
        </p>
      </Secao>

      <Secao titulo="7. Mudanças nestes termos">
        <p>
          Se estes termos mudarem de forma importante, avisaremos e pediremos um novo aceite no próximo acesso.
        </p>
      </Secao>
    </article>
  );
}

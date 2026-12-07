"use client";

import { useActionState, useEffect, useId, useMemo, useState } from "react";
import { salvarPerfil, type EstadoPerfil } from "@/app/(entrada)/boas-vindas/actions";
import { ESTADOS } from "@/lib/estados";

type Disciplina = { id: string; nome: string; conteudos: { id: string; nome: string }[] };

type Props = {
  nome: string;
  disciplinas: Disciplina[];
  inicial: { estado: string; cidade: string; interesses: string[]; mostrarEmail: boolean };
  /** E-mail da conta, para mostrar na pergunta sobre exibi-lo no perfil. */
  email: string;
  voltar: string;
  /** "boas-vindas": primeiro acesso, em dois passos. "editar": tudo numa tela, dentro do site. */
  modo: "boas-vindas" | "editar";
};

const estiloInput =
  "w-full rounded-xl border border-[var(--borda-entrada)] bg-[var(--cartao-entrada)] px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 disabled:opacity-50";

/** Cores dos cartões de interesse (repetem em ciclo). */
const CORES = [
  { fundo: "bg-indigo-500", anel: "ring-indigo-500", suave: "bg-indigo-50 dark:bg-indigo-950/50" },
  { fundo: "bg-fuchsia-500", anel: "ring-fuchsia-500", suave: "bg-fuchsia-50 dark:bg-fuchsia-950/50" },
  { fundo: "bg-amber-500", anel: "ring-amber-500", suave: "bg-amber-50 dark:bg-amber-950/50" },
  { fundo: "bg-emerald-500", anel: "ring-emerald-500", suave: "bg-emerald-50 dark:bg-emerald-950/50" },
  { fundo: "bg-sky-500", anel: "ring-sky-500", suave: "bg-sky-50 dark:bg-sky-950/50" },
  { fundo: "bg-rose-500", anel: "ring-rose-500", suave: "bg-rose-50 dark:bg-rose-950/50" },
];

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function AssistentePerfil({ nome, email, disciplinas, inicial, voltar, modo }: Props) {
  const [estadoForm, acao, pendente] = useActionState<EstadoPerfil, FormData>(salvarPerfil, {});
  const [passo, setPasso] = useState<1 | 2>(1);
  const [uf, setUf] = useState(inicial.estado);
  const [cidade, setCidade] = useState(inicial.cidade);
  const [cidadeOk, setCidadeOk] = useState(Boolean(inicial.cidade));
  const [interesses, setInteresses] = useState<string[]>(inicial.interesses);
  const [mostrarEmail, setMostrarEmail] = useState(inicial.mostrarEmail);
  const umPasso = modo === "editar";
  const localOk = Boolean(uf && cidade && cidadeOk);

  const alternar = (id: string) =>
    setInteresses((l) => (l.includes(id) ? l.filter((i) => i !== id) : [...l, id]));

  const secaoLocal = (
    <section className="flex flex-col gap-5">
      <Cabecalho
        titulo={modo === "editar" ? "Onde você dá aula" : `Olá, ${nome.split(" ")[0]}! Onde você dá aula?`}
        texto="Assim conseguimos mostrar aulas e professores da sua região."
      />
      <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Estado
          <select
            name="estado"
            value={uf}
            onChange={(e) => {
              setUf(e.target.value);
              setCidade("");
              setCidadeOk(false);
            }}
            className={estiloInput}
            required
          >
            <option value="" disabled>
              Escolha...
            </option>
            {ESTADOS.map((e) => (
              <option key={e.uf} value={e.uf}>
                {e.nome}
              </option>
            ))}
          </select>
        </label>
        <SeletorCidade
          uf={uf}
          valor={cidade}
          onChange={(c, valida) => {
            setCidade(c);
            setCidadeOk(valida);
          }}
        />
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--borda-entrada)] p-4 text-sm">
        <input
          type="checkbox"
          checked={mostrarEmail}
          onChange={(e) => setMostrarEmail(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-indigo-600"
        />
        <span className="flex flex-col gap-0.5">
          <span className="font-semibold">Mostrar meu e-mail no meu perfil</span>
          <span className="text-zinc-600 dark:text-zinc-400">
            Assim outros professores podem entrar em contato ({email}) para tirar dúvidas sobre as suas aulas. Você pode mudar isso
            quando quiser em “Meu perfil”.
          </span>
        </span>
      </label>
    </section>
  );

  const secaoInteresses = (
    <section className="flex flex-col gap-5">
      <Cabecalho
        titulo="Quais disciplinas mais te interessam?"
        texto="Opcional. Vamos destacar aulas de robótica ligadas a elas. Você pode mudar quando quiser."
      />
      {disciplinas.length === 0 ? (
        <p className="text-sm text-zinc-500">Ainda não há disciplinas cadastradas.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {disciplinas.map((d, i) => {
            const cor = CORES[i % CORES.length];
            const marcado = interesses.includes(d.id);
            return (
              <li key={d.id}>
                <label
                  className={`group flex h-full cursor-pointer items-start gap-3 rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md ${
                    marcado
                      ? `border-transparent ring-2 ${cor.anel} ${cor.suave}`
                      : "border-[var(--borda-entrada)] bg-[var(--cartao-entrada)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    name="interesses"
                    value={d.id}
                    checked={marcado}
                    onChange={() => alternar(d.id)}
                    className="sr-only"
                  />
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-extrabold text-white ${cor.fundo}`}
                    aria-hidden="true"
                  >
                    {d.nome.charAt(0)}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-bold">{d.nome}</span>
                    <span className="truncate text-xs text-zinc-500">
                      {d.conteudos.length > 0 ? d.conteudos.map((c) => c.nome).join(" · ") : "Sem conteúdos ainda"}
                    </span>
                  </span>
                  <span
                    className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold text-white transition ${
                      marcado ? `border-transparent ${cor.fundo}` : "border-zinc-300 dark:border-zinc-600"
                    }`}
                    aria-hidden="true"
                  >
                    {marcado && "✓"}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  return (
    <form action={acao} className="flex flex-col gap-8">
      <input type="hidden" name="voltar" value={voltar} />
      <input type="hidden" name="mostrarEmail" value={mostrarEmail ? "1" : ""} />
      {/* No modo em dois passos, os campos do passo escondido continuam no formulário. */}
      {!umPasso && passo === 2 && (
        <>
          <input type="hidden" name="estado" value={uf} />
          <input type="hidden" name="cidade" value={cidade} />
        </>
      )}
      {!umPasso && passo === 1 &&
        interesses.map((id) => <input key={id} type="hidden" name="interesses" value={id} />)}

      {!umPasso && <Passos atual={passo} />}

      {(umPasso || passo === 1) && secaoLocal}
      {(umPasso || passo === 2) && secaoInteresses}

      {estadoForm.erro && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300">
          {estadoForm.erro}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {!umPasso && passo === 2 ? (
          <button type="button" onClick={() => setPasso(1)} className="text-sm font-semibold text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
            ← Voltar
          </button>
        ) : (
          <span />
        )}
        {!umPasso && passo === 1 ? (
          <BotaoPrincipal type="button" disabled={!localOk} onClick={() => setPasso(2)}>
            Continuar
          </BotaoPrincipal>
        ) : (
          <div className="flex items-center gap-4">
            {!umPasso && interesses.length === 0 && <span className="text-sm text-zinc-500">Você pode pular esta parte</span>}
            <BotaoPrincipal type="submit" disabled={pendente || !localOk}>
              {pendente ? "Salvando..." : modo === "editar" ? "Salvar alterações" : "Começar a explorar"}
            </BotaoPrincipal>
          </div>
        )}
      </div>
    </form>
  );
}

function Cabecalho({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="text-2xl font-extrabold tracking-tight">{titulo}</h2>
      <p className="text-zinc-600 dark:text-zinc-400">{texto}</p>
    </div>
  );
}

function Passos({ atual }: { atual: 1 | 2 }) {
  return (
    <ol className="flex items-center gap-3 text-xs font-semibold" aria-label="Etapas">
      {["Sua região", "Seus interesses"].map((rotulo, i) => {
        const n = (i + 1) as 1 | 2;
        const feito = n < atual;
        const ativo = n === atual;
        return (
          <li key={rotulo} className="flex items-center gap-3" aria-current={ativo ? "step" : undefined}>
            {i > 0 && <span className={`h-px w-8 ${feito || ativo ? "bg-indigo-500" : "bg-[var(--borda-entrada)]"}`} />}
            <span className={`flex h-7 w-7 items-center justify-center rounded-full ${ativo || feito ? "bg-indigo-600 text-white" : "bg-[var(--borda-entrada)] text-zinc-500"}`}>
              {feito ? "✓" : n}
            </span>
            <span className={ativo ? "" : "text-zinc-500"}>{rotulo}</span>
          </li>
        );
      })}
    </ol>
  );
}

function BotaoPrincipal(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:bg-indigo-700 disabled:translate-y-0 disabled:opacity-50 disabled:shadow-none"
    />
  );
}

/** Campo de cidade com busca, usando a lista de municípios do IBGE da UF escolhida. */
function SeletorCidade({
  uf,
  valor,
  onChange,
}: {
  uf: string;
  valor: string;
  onChange: (cidade: string, valida: boolean) => void;
}) {
  const id = useId();
  // Lista carregada e a UF a que ela pertence; enquanto não baterem, está carregando.
  const [carregadas, setCarregadas] = useState<{ uf: string; lista: string[] }>({ uf: "", lista: [] });
  const [aberto, setAberto] = useState(false);
  const [destaque, setDestaque] = useState(0);
  const carregando = Boolean(uf) && carregadas.uf !== uf;
  const cidades = useMemo(() => (carregando ? [] : carregadas.lista), [carregando, carregadas.lista]);

  useEffect(() => {
    if (!uf) return;
    let ativo = true;
    fetch(`/municipios/${uf}.json`)
      .then((r) => r.json())
      .then((l: string[]) => {
        if (!ativo) return;
        setCarregadas({ uf, lista: [...l].sort((a, b) => a.localeCompare(b, "pt-BR")) });
        // Estado com um só município (DF): já preenche.
        if (l.length === 1) onChange(l[0], true);
      });
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uf]);

  const termo = semAcento(valor.trim());
  const opcoes = useMemo(() => {
    if (!termo) return cidades.slice(0, 50);
    const comeca = cidades.filter((c) => semAcento(c).startsWith(termo));
    const contem = cidades.filter((c) => !semAcento(c).startsWith(termo) && semAcento(c).includes(termo));
    return [...comeca, ...contem].slice(0, 50);
  }, [cidades, termo]);

  function escolher(c: string) {
    onChange(c, true);
    setAberto(false);
  }

  return (
    <div className="relative flex flex-col gap-1.5 text-sm font-medium">
      <label htmlFor={id}>Cidade</label>
      <input
        id={id}
        name="cidade"
        role="combobox"
        aria-expanded={aberto}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        autoComplete="off"
        disabled={!uf || carregando}
        placeholder={!uf ? "Escolha o estado primeiro" : carregando ? "Carregando cidades..." : "Digite para buscar"}
        value={valor}
        onChange={(e) => {
          const v = e.target.value;
          onChange(v, cidades.includes(v));
          setAberto(true);
          setDestaque(0);
        }}
        onFocus={() => setAberto(true)}
        onBlur={() => setTimeout(() => setAberto(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setAberto(true);
            setDestaque((d) => Math.min(d + 1, opcoes.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setDestaque((d) => Math.max(d - 1, 0));
          } else if (e.key === "Enter" && aberto && opcoes[destaque]) {
            e.preventDefault();
            escolher(opcoes[destaque]);
          } else if (e.key === "Escape") {
            setAberto(false);
          }
        }}
        className={estiloInput}
        required
      />
      {aberto && uf && !carregando && (
        <ul
          id={`${id}-lista`}
          role="listbox"
          className="absolute top-full z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-[var(--borda-entrada)] bg-[var(--cartao-entrada)] p-1 font-normal shadow-xl"
        >
          {opcoes.length === 0 ? (
            <li className="px-3 py-2 text-zinc-500">Nenhuma cidade encontrada</li>
          ) : (
            opcoes.map((c, i) => (
              <li
                key={c}
                role="option"
                aria-selected={i === destaque}
                onMouseDown={(e) => {
                  e.preventDefault();
                  escolher(c);
                }}
                onMouseEnter={() => setDestaque(i)}
                className={`cursor-pointer rounded-lg px-3 py-2 ${i === destaque ? "bg-indigo-50 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-100" : ""}`}
              >
                {c}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

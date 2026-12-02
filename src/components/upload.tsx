"use client";

import { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";

export type ModoUpload = "blob" | "local";
export type ArquivoEnviado = { url: string; nome: string };

const LIMITE_SERVIDOR = 4.5 * 1024 * 1024;
const TEMPO_LIMITE = 60_000; // 1 minuto por arquivo

/**
 * Reduz fotos no navegador antes de enviar (lado maior até 1920 px, JPEG).
 * Uma foto de celular de 5 MB costuma cair para menos de 500 KB: envio rápido mesmo em internet fraca.
 * Se o navegador não conseguir ler a imagem (ex.: HEIC fora do Safari), envia a original.
 */
async function reduzirFoto(arquivo: File): Promise<File> {
  if (!arquivo.type.startsWith("image/") || arquivo.type === "image/gif" || arquivo.type === "image/svg+xml") return arquivo;
  try {
    const bitmap = await createImageBitmap(arquivo);
    const escala = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
    if (escala === 1 && arquivo.size < 800 * 1024 && arquivo.type === "image/jpeg") return arquivo;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * escala);
    canvas.height = Math.round(bitmap.height * escala);
    const ctx = canvas.getContext("2d");
    if (!ctx) return arquivo;
    ctx.fillStyle = "#ffffff"; // fundo branco para PNG com transparência
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    if (!blob || blob.size >= arquivo.size) return arquivo;
    const nome = arquivo.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], nome, { type: "image/jpeg" });
  } catch {
    return arquivo;
  }
}

/** Envia pelo servidor do site (que grava no Vercel Blob ou, em desenvolvimento, numa pasta). */
async function enviarPeloServidor(arquivo: File, nomeOriginal: string): Promise<ArquivoEnviado> {
  const form = new FormData();
  form.append("arquivo", arquivo);
  let resp: Response;
  try {
    resp = await fetch("/api/upload", { method: "POST", body: form, signal: AbortSignal.timeout(TEMPO_LIMITE) });
  } catch {
    throw new Error(`O envio de "${nomeOriginal}" demorou demais ou a conexão caiu. Tente de novo.`);
  }
  if (resp.status === 413) throw new Error(`"${nomeOriginal}" é grande demais. Envie arquivos de até 4,5 MB.`);
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(json.erro ?? "Não foi possível enviar o arquivo. Tente de novo.");
  return { url: json.url, nome: nomeOriginal };
}

async function enviarArquivo(original: File, modo: ModoUpload): Promise<ArquivoEnviado> {
  const arquivo = await reduzirFoto(original);
  // Fotos (já reduzidas) e arquivos pequenos vão pelo servidor: é o caminho mais confiável.
  if (modo === "local" || arquivo.size <= LIMITE_SERVIDOR) return enviarPeloServidor(arquivo, original.name);

  // Arquivos grandes (ex.: PDF do manual) vão direto do navegador para o Vercel Blob, com tempo limite:
  // sem isso, a biblioteca do Blob fica tentando de novo indefinidamente quando a conexão falha.
  try {
    const r = await upload(`aulas/${arquivo.name}`, arquivo, {
      access: "public",
      handleUploadUrl: "/api/upload",
      abortSignal: AbortSignal.timeout(3 * TEMPO_LIMITE),
    });
    return { url: r.url, nome: original.name };
  } catch {
    throw new Error(
      `Não foi possível enviar "${original.name}" (${(arquivo.size / 1024 / 1024).toFixed(1)} MB). ` +
        "Tente um arquivo menor que 4,5 MB ou cole um link (Google Drive, por exemplo).",
    );
  }
}

function useEnvio(modo: ModoUpload) {
  const [enviando, setEnviando] = useState(0);
  const [erro, setErro] = useState<string>();
  async function enviar(arquivos: File[]) {
    setErro(undefined);
    setEnviando(arquivos.length);
    try {
      // Cada arquivo independe dos outros: os que derem certo entram mesmo se algum falhar.
      const resultados = await Promise.allSettled(arquivos.map((a) => enviarArquivo(a, modo)));
      const falhas = resultados.filter((r): r is PromiseRejectedResult => r.status === "rejected");
      if (falhas.length) setErro(falhas.map((f) => (f.reason as Error).message).join(" "));
      return resultados.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
    } finally {
      setEnviando(0);
    }
  }
  return { enviar, enviando, erro };
}

/**
 * Galeria de imagens com envio múltiplo (clique ou arraste).
 * Controlado: `valor` e `onChange`. Com `name`, o valor também vai no formulário como JSON.
 */
export function UploadImagens({
  modo,
  valor,
  onChange,
  name,
  texto = "Arraste fotos para cá ou clique para escolher",
}: {
  modo: ModoUpload;
  valor: ArquivoEnviado[];
  onChange: (v: ArquivoEnviado[]) => void;
  name?: string;
  texto?: string;
}) {
  const { enviar, enviando, erro } = useEnvio(modo);
  const [arrastando, setArrastando] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // Mantém a lista atual mesmo que o pai re-renderize durante o envio.
  const atual = useRef(valor);
  useEffect(() => {
    atual.current = valor;
  }, [valor]);

  async function adicionar(arquivos: File[]) {
    const imagens = arquivos.filter((a) => a.type.startsWith("image/"));
    if (imagens.length === 0) return;
    const novos = await enviar(imagens);
    onChange([...atual.current, ...novos]);
  }

  return (
    <div className="flex flex-col gap-3">
      {name && <input type="hidden" name={name} value={JSON.stringify(valor)} />}
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setArrastando(true);
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault();
          setArrastando(false);
          adicionar(Array.from(e.dataTransfer.files));
        }}
        disabled={enviando > 0}
        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center text-sm transition ${
          arrastando
            ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40"
            : "border-zinc-300 hover:border-indigo-400 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
        }`}
      >
        <svg width="28" height="28" viewBox="0 0 24 24" className="text-indigo-500" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="9" cy="10" r="1.8" fill="currentColor" />
          <path d="M4 17l5-4 4 3 3-2 4 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
        <span className="font-semibold">{enviando ? `Enviando ${enviando} foto(s)...` : texto}</span>
        <span className="text-xs text-zinc-500">JPG, PNG ou WebP · várias de uma vez · fotos grandes são reduzidas automaticamente</span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const arquivos = Array.from(e.target.files ?? []);
          e.target.value = "";
          adicionar(arquivos);
        }}
      />
      {erro && <span className="text-xs text-red-600">{erro}</span>}
      {valor.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {valor.map((img) => (
            <li key={img.url} className="group relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.nome} className="aspect-square w-full rounded-xl border border-zinc-200 object-cover dark:border-zinc-800" />
              <button
                type="button"
                aria-label={`Remover ${img.nome}`}
                onClick={() => onChange(valor.filter((i) => i.url !== img.url))}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-xs text-white opacity-90 transition hover:bg-red-600"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Link externo ou envio de arquivo. Controlado: `valor` (URL) e `onChange`. */
export function LinkOuArquivo({
  modo,
  valor,
  onChange,
  accept,
  placeholder = "https://...",
}: {
  modo: ModoUpload;
  valor: { url: string; nome?: string };
  onChange: (v: { url: string; nome?: string }) => void;
  accept?: string;
  placeholder?: string;
}) {
  const [tipo, setTipo] = useState<"link" | "arquivo">(valor.nome ? "arquivo" : "link");
  const { enviar, enviando, erro } = useEnvio(modo);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col gap-2">
      <div className="inline-flex w-fit rounded-xl bg-zinc-100 p-1 text-sm dark:bg-zinc-800" role="radiogroup">
        {(["link", "arquivo"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={tipo === t}
            onClick={() => {
              setTipo(t);
              onChange({ url: "" });
            }}
            className={`rounded-lg px-3 py-1.5 font-semibold transition ${tipo === t ? "bg-white shadow-sm dark:bg-zinc-950" : "text-zinc-500"}`}
          >
            {t === "link" ? "Colar link" : "Enviar arquivo"}
          </button>
        ))}
      </div>
      {tipo === "link" ? (
        <input
          type="url"
          placeholder={placeholder}
          value={valor.url}
          onChange={(e) => onChange({ url: e.target.value })}
          className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15 dark:border-zinc-700 dark:bg-zinc-900"
        />
      ) : valor.nome ? (
        <div className="flex items-center gap-3 rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm dark:border-zinc-700">
          <span aria-hidden="true">📄</span>
          <a href={valor.url} target="_blank" rel="noreferrer" className="flex-1 truncate font-semibold underline">
            {valor.nome}
          </a>
          <button type="button" className="text-xs font-semibold text-red-600" onClick={() => onChange({ url: "" })}>
            Remover
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            disabled={enviando > 0}
            onClick={() => input.current?.click()}
            className="rounded-xl border-2 border-dashed border-zinc-300 px-4 py-4 text-sm font-semibold transition hover:border-indigo-400 dark:border-zinc-700"
          >
            {enviando ? "Enviando..." : "Escolher arquivo"}
          </button>
          <input
            ref={input}
            type="file"
            accept={accept}
            className="hidden"
            onChange={async (e) => {
              const arquivo = e.target.files?.[0];
              e.target.value = "";
              if (!arquivo) return;
              const [enviado] = await enviar([arquivo]);
              if (enviado) onChange(enviado);
            }}
          />
        </>
      )}
      {erro && <span className="text-xs text-red-600">{erro}</span>}
    </div>
  );
}

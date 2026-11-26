"use client";

import { useState } from "react";
import { upload } from "@vercel/blob/client";
import { estiloBotaoSecundario, estiloCampo } from "./ui";

export type ModoUpload = "blob" | "local";
export type ArquivoEnviado = { url: string; nome: string };

async function enviarArquivo(arquivo: File, modo: ModoUpload): Promise<ArquivoEnviado> {
  if (modo === "blob") {
    const r = await upload(`aulas/${arquivo.name}`, arquivo, { access: "public", handleUploadUrl: "/api/upload" });
    return { url: r.url, nome: arquivo.name };
  }
  const form = new FormData();
  form.append("arquivo", arquivo);
  const resp = await fetch("/api/upload", { method: "POST", body: form });
  const json = await resp.json();
  if (!resp.ok) throw new Error(json.erro ?? "Falha no envio");
  return { url: json.url, nome: arquivo.name };
}

function useEnvio(modo: ModoUpload) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string>();
  async function enviar(arquivos: File[]) {
    setErro(undefined);
    setEnviando(true);
    try {
      return await Promise.all(arquivos.map((a) => enviarArquivo(a, modo)));
    } catch (e) {
      setErro((e as Error).message || "Não foi possível enviar o arquivo.");
      return [];
    } finally {
      setEnviando(false);
    }
  }
  return { enviar, enviando, erro };
}

/** Galeria de imagens com envio múltiplo. O valor vai para o formulário como JSON em `name`. */
export function UploadImagens({ name, modo, inicial = [] }: { name: string; modo: ModoUpload; inicial?: ArquivoEnviado[] }) {
  const [imagens, setImagens] = useState<ArquivoEnviado[]>(inicial);
  const { enviar, enviando, erro } = useEnvio(modo);

  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name={name} value={JSON.stringify(imagens)} />
      {imagens.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {imagens.map((img) => (
            <li key={img.url} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.nome} className="h-24 w-24 rounded-md border border-zinc-200 object-cover dark:border-zinc-800" />
              <button
                type="button"
                aria-label={`Remover ${img.nome}`}
                onClick={() => setImagens((l) => l.filter((i) => i.url !== img.url))}
                className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 text-xs text-white"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        type="file"
        accept="image/*"
        multiple
        disabled={enviando}
        className="text-sm font-normal"
        onChange={async (e) => {
          const arquivos = Array.from(e.target.files ?? []);
          e.target.value = "";
          const novos = await enviar(arquivos);
          setImagens((l) => [...l, ...novos]);
        }}
      />
      {enviando && <span className="text-xs text-zinc-500">Enviando...</span>}
      {erro && <span className="text-xs text-red-600">{erro}</span>}
    </div>
  );
}

/** Campo que aceita um link externo ou o envio de um arquivo. O valor final (URL) vai em `name`. */
export function LinkOuArquivo({
  name,
  modo,
  accept,
  inicial = "",
}: {
  name: string;
  modo: ModoUpload;
  accept?: string;
  inicial?: string;
}) {
  const [tipo, setTipo] = useState<"link" | "arquivo">("link");
  const [url, setUrl] = useState(inicial);
  const [nomeArquivo, setNomeArquivo] = useState<string>();
  const { enviar, enviando, erro } = useEnvio(modo);

  return (
    <div className="flex flex-col gap-2 font-normal">
      <input type="hidden" name={name} value={url} />
      <div className="flex gap-4 text-sm">
        {(["link", "arquivo"] as const).map((t) => (
          <label key={t} className="flex items-center gap-1">
            <input
              type="radio"
              checked={tipo === t}
              onChange={() => {
                setTipo(t);
                setUrl("");
                setNomeArquivo(undefined);
              }}
            />
            {t === "link" ? "Link" : "Enviar arquivo"}
          </label>
        ))}
      </div>
      {tipo === "link" ? (
        <input
          type="url"
          placeholder="https://..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className={estiloCampo}
        />
      ) : nomeArquivo ? (
        <div className="flex items-center gap-3 text-sm">
          <a href={url} target="_blank" rel="noreferrer" className="underline">
            {nomeArquivo}
          </a>
          <button
            type="button"
            className={estiloBotaoSecundario}
            onClick={() => {
              setUrl("");
              setNomeArquivo(undefined);
            }}
          >
            Trocar
          </button>
        </div>
      ) : (
        <input
          type="file"
          accept={accept}
          disabled={enviando}
          className="text-sm"
          onChange={async (e) => {
            const arquivo = e.target.files?.[0];
            if (!arquivo) return;
            const [enviado] = await enviar([arquivo]);
            if (enviado) {
              setUrl(enviado.url);
              setNomeArquivo(enviado.nome);
            }
          }}
        />
      )}
      {enviando && <span className="text-xs text-zinc-500">Enviando...</span>}
      {erro && <span className="text-xs text-red-600">{erro}</span>}
    </div>
  );
}

/* eslint-disable jsx-a11y/alt-text -- o <Image> do react-pdf não é um <img> e não aceita alt */
import { Document, Image, Link, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { carregarImagem } from "./imagens";

export type AulaPdf = {
  titulo: string;
  autor: string | null;
  adaptadaDe: string | null;
  baseadaEm: string | null;
  /** Ex.: "Montagem: fácil · Programação: média". */
  dificuldade: string | null;
  disciplinas: string[];
  conteudos: string[];
  objetivo: string | null;
  contextualizacao: string | null;
  descricaoAtividade: string | null;
  kits: string[];
  linguagem: string | null;
  publico: string | null;
  competicoes: string[];
  componentesRobo: string[];
  materiais: string[];
  manualUrl: string | null;
  codigoUrl: string | null;
  /** Lógica explicada em palavras (vazio = não informada). */
  logica: string[];
  codigoTexto: string | null;
  codigoIa: boolean;
  videos: string[];
  fotosRobo: string[];
  fotosAtividade: string[];
  url: string;
  origem: string;
};

const cor = { primaria: "#4f46e5", texto: "#18181b", suave: "#71717a", borda: "#e4e4e7", fundo: "#f5f3ff" };

const s = StyleSheet.create({
  pagina: { paddingTop: 36, paddingBottom: 48, paddingHorizontal: 40, fontSize: 10.5, color: cor.texto, fontFamily: "Helvetica", lineHeight: 1.45 },
  topo: { flexDirection: "row", justifyContent: "space-between", marginBottom: 18, paddingBottom: 8, borderBottom: `2 solid ${cor.primaria}` },
  marca: { fontSize: 11, fontFamily: "Helvetica-Bold", color: cor.primaria },
  topoTexto: { fontSize: 9, color: cor.suave },
  titulo: { fontSize: 22, fontFamily: "Helvetica-Bold", marginBottom: 4, lineHeight: 1.2 },
  meta: { fontSize: 10, color: cor.suave, marginBottom: 2 },
  etiquetas: { flexDirection: "row", flexWrap: "wrap", marginTop: 8, marginBottom: 6 },
  etiqueta: { backgroundColor: cor.fundo, color: cor.primaria, fontSize: 9, paddingVertical: 2, paddingHorizontal: 6, borderRadius: 8, marginRight: 4, marginBottom: 4 },
  secao: { marginTop: 14 },
  secaoTitulo: { fontSize: 12.5, fontFamily: "Helvetica-Bold", color: cor.primaria, marginBottom: 5 },
  grade: { flexDirection: "row", marginTop: 14, border: `1 solid ${cor.borda}`, borderRadius: 6 },
  celula: { flex: 1, padding: 8 },
  rotulo: { fontSize: 8.5, fontFamily: "Helvetica-Bold", color: cor.suave, textTransform: "uppercase", marginBottom: 2 },
  item: { flexDirection: "row", marginBottom: 2 },
  marcador: { width: 10, color: cor.primaria },
  link: { color: cor.primaria, textDecoration: "underline" },
  fotos: { flexDirection: "row", flexWrap: "wrap", marginTop: 4 },
  foto: { width: 160, height: 120, objectFit: "cover", marginRight: 8, marginBottom: 8, borderRadius: 4 },
  codigo: { fontFamily: "Courier", fontSize: 8.5, lineHeight: 1.35, backgroundColor: "#f4f4f5", padding: 8, borderRadius: 4 },
  rodape: { position: "absolute", bottom: 22, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 8, color: cor.suave },
});

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <View style={s.secao}>
      <Text style={s.secaoTitulo}>{titulo}</Text>
      {children}
    </View>
  );
}

function Lista({ itens }: { itens: string[] }) {
  return (
    <View>
      {itens.map((t, i) => (
        <View key={i} style={s.item}>
          <Text style={s.marcador}>•</Text>
          <Text style={{ flex: 1 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

export async function gerarPdfAula(a: AulaPdf): Promise<Buffer> {
  const [fotosRobo, fotosAtividade] = await Promise.all([
    Promise.all(a.fotosRobo.slice(0, 4).map(carregarImagem)),
    Promise.all(a.fotosAtividade.slice(0, 4).map(carregarImagem)),
  ]);
  const hoje = new Date().toLocaleDateString("pt-BR");
  const link = (u: string) => (u.startsWith("/") ? new URL(u, a.origem).toString() : u);

  const doc = (
    <Document title={a.titulo} author={a.autor ?? "RAP-LRE"} subject="Plano de aula de robótica" creator="RAP-LRE" language="pt-BR">
      <Page size="A4" style={s.pagina}>
        <View style={s.topo} fixed>
          <Text style={s.marca}>RAP-LRE · Plano de aula de robótica</Text>
          <Text style={s.topoTexto}>Gerado em {hoje}</Text>
        </View>

        <Text style={s.titulo}>{a.titulo}</Text>
        {a.autor && <Text style={s.meta}>Autor(a): {a.autor}</Text>}
        {a.adaptadaDe && <Text style={s.meta}>Adaptada de: {a.adaptadaDe}</Text>}
        {a.baseadaEm && <Text style={s.meta}>Baseada em: {a.baseadaEm}</Text>}
        {a.publico && <Text style={s.meta}>Para: {a.publico}</Text>}
        {a.dificuldade && <Text style={s.meta}>Dificuldade: {a.dificuldade}</Text>}
        {a.competicoes.length > 0 && <Text style={s.meta}>Prepara para: {a.competicoes.join(", ")}</Text>}
        {a.disciplinas.length + a.conteudos.length > 0 && (
          <View style={s.etiquetas}>
            {[...a.disciplinas, ...a.conteudos].map((d) => (
              <Text key={d} style={s.etiqueta}>
                {d}
              </Text>
            ))}
          </View>
        )}

        {a.objetivo && (
          <Secao titulo="Objetivo">
            <Text>{a.objetivo}</Text>
          </Secao>
        )}
        {a.contextualizacao && (
          <Secao titulo="Contextualização">
            <Text>{a.contextualizacao}</Text>
          </Secao>
        )}

        <View style={s.grade} wrap={false}>
          <View style={[s.celula, { borderRight: `1 solid ${cor.borda}` }]}>
            <Text style={s.rotulo}>Kit(s) ou controlador</Text>
            <Text>{a.kits.length ? a.kits.join(", ") : "Não informado"}</Text>
          </View>
          <View style={s.celula}>
            <Text style={s.rotulo}>Linguagem de programação</Text>
            <Text>{a.linguagem ?? "Não informada"}</Text>
          </View>
        </View>

        {a.componentesRobo.length > 0 && (
          <Secao titulo="Componentes do robô">
            <Lista itens={a.componentesRobo} />
          </Secao>
        )}
        {a.materiais.length > 0 && (
          <Secao titulo="Materiais da atividade">
            <Lista itens={a.materiais} />
          </Secao>
        )}
        {a.descricaoAtividade && (
          <Secao titulo="Descrição da atividade">
            <Text>{a.descricaoAtividade}</Text>
          </Secao>
        )}

        {a.logica.length > 0 && (
          <Secao titulo="Lógica do robô">
            {a.logica.map((l, i) => (
              <Text key={i}>{l}</Text>
            ))}
          </Secao>
        )}
        {a.codigoTexto && (
          <Secao titulo={a.codigoIa ? "Código (gerado com IA; teste antes da aula)" : "Código"}>
            <Text style={s.codigo}>{a.codigoTexto}</Text>
          </Secao>
        )}
        {(a.manualUrl || a.codigoUrl || a.videos.length > 0) && (
          <Secao titulo="Links">
            {a.manualUrl && (
              <Text>
                Manual de montagem: <Link src={link(a.manualUrl)} style={s.link}>{link(a.manualUrl)}</Link>
              </Text>
            )}
            {a.codigoUrl && (
              <Text>
                Código: <Link src={link(a.codigoUrl)} style={s.link}>{link(a.codigoUrl)}</Link>
              </Text>
            )}
            {a.videos.map((v, i) => (
              <Text key={v}>
                Vídeo {i + 1}: <Link src={v} style={s.link}>{v}</Link>
              </Text>
            ))}
          </Secao>
        )}

        {fotosRobo.some(Boolean) && (
          <Secao titulo="Fotos do robô">
            <View style={s.fotos}>
              {fotosRobo.map((f, i) => f && <Image key={i} src={f} style={s.foto} />)}
            </View>
          </Secao>
        )}
        {fotosAtividade.some(Boolean) && (
          <Secao titulo="Realização da atividade">
            <View style={s.fotos}>
              {fotosAtividade.map((f, i) => f && <Image key={i} src={f} style={s.foto} />)}
            </View>
          </Secao>
        )}

        <View style={s.rodape} fixed>
          <Link src={a.url} style={{ color: cor.suave }}>{a.url}</Link>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}

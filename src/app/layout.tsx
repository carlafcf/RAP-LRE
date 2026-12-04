import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { urlDoSite } from "@/lib/site";
import "./globals.css";

const fonte = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--fonte-base" });

const descricao = "Repositório de aulas de robótica para professores: encontre, compartilhe, adapte e gere planos de aula com IA.";

export const metadata: Metadata = {
  // Base para os links absolutos das prévias (WhatsApp, redes sociais).
  metadataBase: new URL(urlDoSite()),
  title: "RAP-LRE · Repositório de aulas de robótica",
  description: descricao,
  openGraph: { siteName: "RAP-LRE", locale: "pt_BR", type: "website", description: descricao },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${fonte.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

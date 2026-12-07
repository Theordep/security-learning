import type { Metadata } from "next";
import { getClientTree } from "@/lib/content";
import { Shell } from "@/components/Shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Segurança de Aplicações", template: "%s · Segurança de Aplicações" },
  description: "Guia de estudos de segurança de código para quem desenvolve software.",
};

// Aplica o tema salvo antes da primeira pintura, evitando o flash de tema errado.
const themeScript = `(function(){try{var t=localStorage.getItem('sl:theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Shell tree={getClientTree()}>{children}</Shell>
      </body>
    </html>
  );
}

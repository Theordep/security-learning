import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

// Observação: no GitHub Pages de projeto (usuario.github.io/repositorio), buscadores leem
// o robots.txt da raiz do domínio, não este. Ele vale quando o site estiver na raiz
// (domínio próprio ou repositório usuario.github.io); o sitemap continua útil de qualquer forma.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: absoluteUrl("/sitemap.xml").replace(/\/$/, ""),
  };
}

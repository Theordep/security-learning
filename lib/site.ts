// Endereço público do site. No GitHub Pages o workflow define
// NEXT_PUBLIC_SITE_URL=https://<usuario>.github.io/<repositorio> (já inclui o basePath).
const fallback = `http://localhost:3000${process.env.NEXT_PUBLIC_BASE_PATH || ""}`;

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || fallback).replace(/\/+$/, "");
export const SITE_NAME = "Segurança de Aplicações";
export const SITE_DESCRIPTION = "Guia de estudos de segurança de código para quem desenvolve software.";

/** URL absoluta de uma rota do site, com a barra final usada pelo export estático. */
export function absoluteUrl(path = "/") {
  const clean = path.replace(/^\/+|\/+$/g, "");
  return `${SITE_URL}/${clean ? `${clean}/` : ""}`;
}

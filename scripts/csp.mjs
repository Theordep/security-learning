// Content Security Policy para o site estático.
//
// O GitHub Pages não deixa configurar headers, então o CSP vai num <meta http-equiv>.
// No export estático do App Router o Next coloca scripts inline em cada página (o script
// de tema do layout e o payload RSC, `self.__next_f.push(...)`), e o conteúdo deles muda
// de página para página. Em vez de liberar 'unsafe-inline', este passo roda depois do
// `next build`, calcula o SHA-256 de cada script inline de cada HTML e injeta um CSP
// próprio daquela página, com exatamente esses hashes.
//
// Uso: node scripts/csp.mjs [pasta]   (padrão: out/)
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const outDir = path.resolve(process.argv[2] ?? "out");

const walk = (dir) =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith(".html") ? [path.join(dir, e.name)] : []));

const sha256 = (text) => `'sha256-${crypto.createHash("sha256").update(text, "utf8").digest("base64")}'`;

export function inlineScriptHashes(html) {
  const hashes = new Set();
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc\s*=/i.test(attrs)) continue;
    hashes.add(sha256(body));
  }
  return [...hashes];
}

export function policyFor(html) {
  return [
    "default-src 'self'",
    `script-src 'self' ${inlineScriptHashes(html).join(" ")}`.trim(),
    "style-src 'self'",
    "img-src 'self' data:", // data: para o ícone de check em SVG embutido no CSS
    "font-src 'self'",
    "connect-src 'self'", // índice de busca e payloads RSC da navegação
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join("; ");
}

if (!fs.existsSync(outDir)) {
  console.error(`csp: pasta ${outDir} não existe. Rode next build antes.`);
  process.exit(1);
}

let count = 0;
for (const file of walk(outDir)) {
  let html = fs.readFileSync(file, "utf8");
  html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/i, ""); // idempotente
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policyFor(html)}"/>`;
  // Logo após o charset: o CSP precisa vir antes de qualquer script que ele governa.
  const anchor = html.match(/<meta charSet="utf-8"\/>|<head[^>]*>/i);
  if (!anchor) {
    console.error(`csp: ${path.relative(outDir, file)} não tem <head>; ignorado.`);
    continue;
  }
  const at = anchor.index + anchor[0].length;
  fs.writeFileSync(file, html.slice(0, at) + meta + html.slice(at));
  count++;
}
console.log(`csp: política aplicada em ${count} páginas.`);

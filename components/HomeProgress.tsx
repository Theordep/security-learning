"use client";

import { useRef, useState } from "react";
import { getStudied, parseImportedProgress, resetStudied, setStudied, useStudied } from "@/lib/progress";

function count(slugs: string[], studied: string[]) {
  const done = slugs.filter((s) => studied.includes(s)).length;
  return { done, pct: slugs.length ? Math.round((done / slugs.length) * 100) : 0 };
}

export function ProgressBar({ slugs, label }: { slugs: string[]; label: string }) {
  const { done, pct } = count(slugs, useStudied());
  return (
    <div className="progress">
      <div
        className="progress-track"
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${done} de ${slugs.length} páginas`}
      >
        {/* Sem atributo style quando 0% (sempre o caso no HTML estático): o CSS já começa em
            scaleX(0), e o CSP pode proibir estilos inline. No cliente o React aplica o valor via
            CSSOM, que o CSP não bloqueia. */}
        <div className="progress-fill" style={pct ? { transform: `scaleX(${pct / 100})` } : undefined} />
      </div>
      <span className="progress-label">
        {done}/{slugs.length}
      </span>
    </div>
  );
}

export function OverallProgress({ slugs }: { slugs: string[] }) {
  const { done, pct } = count(slugs, useStudied());
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportProgress = () => {
    const blob = new Blob([JSON.stringify(getStudied(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "progresso-seguranca.json";
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Progresso exportado.");
  };

  const importProgress = async (file: File) => {
    const result = parseImportedProgress(await file.text(), file.size, slugs);
    if (!result.ok) {
      setMessage(result.error);
      return;
    }
    if (done > 0 && !confirm(`Substituir o progresso atual (${done} páginas) pelo do arquivo (${result.slugs.length})?`))
      return;
    setStudied(result.slugs);
    setMessage(
      `${result.slugs.length} páginas importadas.` +
        (result.ignored ? ` ${result.ignored} item(ns) ignorado(s) por não existirem no guia.` : "")
    );
  };
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="overall">
      <svg className="ring" width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`${pct}% estudado`}>
        <circle className="ring-track" cx="32" cy="32" r={r} />
        <circle
          className="ring-fill"
          cx="32"
          cy="32"
          r={r}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
        />
        <text x="32" y="32" className="ring-text" dominantBaseline="central" textAnchor="middle">
          {pct}%
        </text>
      </svg>
      <div className="overall-copy">
        <span className="overall-title">Seu progresso</span>
        <span className="overall-text">
          {done === 0
            ? `${slugs.length} páginas para estudar. Marque cada uma ao terminar.`
            : `${done} de ${slugs.length} páginas estudadas.`}
        </span>
        <div className="overall-actions">
          {done > 0 && (
            <button className="link-btn" onClick={exportProgress}>
              Exportar progresso
            </button>
          )}
          <button className="link-btn" onClick={() => fileRef.current?.click()}>
            Importar progresso
          </button>
          {done > 0 && (
            <button
              className="link-btn"
              onClick={() => {
                if (confirm("Apagar todo o progresso salvo neste navegador? Não dá para desfazer.")) {
                  resetStudied();
                  setMessage("Progresso zerado.");
                }
              }}
            >
              Zerar
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // permite importar o mesmo arquivo de novo
            if (file) void importProgress(file);
          }}
        />
        {message && (
          <span className="overall-message" role="status">
            {message}
          </span>
        )}
      </div>
    </div>
  );
}

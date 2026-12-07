"use client";

import { resetStudied, useStudied } from "@/lib/progress";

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
        <div className="progress-fill" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
      <span className="progress-label">
        {done}/{slugs.length}
      </span>
    </div>
  );
}

export function OverallProgress({ slugs }: { slugs: string[] }) {
  const { done, pct } = count(slugs, useStudied());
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
        {done > 0 && (
          <button
            className="link-btn"
            onClick={() => {
              if (confirm("Apagar todo o progresso salvo neste navegador? Não dá para desfazer.")) resetStudied();
            }}
          >
            Zerar progresso
          </button>
        )}
      </div>
    </div>
  );
}

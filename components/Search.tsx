"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { animate } from "motion";
import { SPRING, prefersReducedMotion } from "@/lib/motion";

export type SearchDoc = {
  title: string;
  description: string;
  href: string;
  section: string;
  headings: { id: string; text: string }[];
  text: string;
};

type Result = { doc: SearchDoc; score: number; href: string; heading?: string; snippet?: string };

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
let indexPromise: Promise<SearchDoc[]> | null = null;

function loadIndex() {
  indexPromise ??= fetch(`${basePath}/search-index.json`).then((r) => r.json());
  return indexPromise;
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function search(docs: SearchDoc[], query: string): Result[] {
  const terms = norm(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const results: Result[] = [];
  for (const doc of docs) {
    const title = norm(doc.title);
    const desc = norm(doc.description);
    const text = norm(doc.text);
    const heads = doc.headings.map((h) => ({ ...h, n: norm(h.text) }));
    let score = 0;
    let ok = true;
    for (const t of terms) {
      const inTitle = title.includes(t);
      const inHead = heads.some((h) => h.n.includes(t));
      const inDesc = desc.includes(t);
      const inText = text.includes(t);
      if (!inTitle && !inHead && !inDesc && !inText) {
        ok = false;
        break;
      }
      score += (inTitle ? 10 : 0) + (inHead ? 5 : 0) + (inDesc ? 3 : 0) + (inText ? 1 : 0);
    }
    if (!ok) continue;
    const heading = heads.find((h) => terms.every((t) => h.n.includes(t))) ?? heads.find((h) => h.n.includes(terms[0]));
    const pos = text.indexOf(terms[0]);
    const snippet =
      pos >= 0
        ? (pos > 60 ? "…" : "") + doc.text.slice(Math.max(0, pos - 60), pos + 100).trim() + "…"
        : doc.description;
    results.push({
      doc,
      score,
      href: heading && !title.includes(terms[0]) ? `${doc.href}#${heading.id}` : doc.href,
      heading: heading?.text,
      snippet,
    });
  }
  return results.sort((a, b) => b.score - a.score).slice(0, 20);
}

export function Search({
  open,
  origin,
  onClose,
  onExited,
}: {
  open: boolean;
  origin: DOMRect | null;
  onClose: () => void;
  onExited: () => void;
}) {
  const [docs, setDocs] = useState<SearchDoc[] | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const router = useRouter();

  useEffect(() => {
    loadIndex().then(setDocs).catch(() => setDocs([]));
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // O painel "se materializa" a partir do botão que o abriu e volta para ele ao fechar.
  // Animamos sempre a partir do valor atual, então reabrir no meio do fechamento é contínuo.
  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    const dialog = dialogRef.current;
    if (!overlay || !dialog) return;
    const reduce = prefersReducedMotion();

    if (origin) {
      const r = dialog.getBoundingClientRect();
      dialog.style.transformOrigin = `${origin.left + origin.width / 2 - r.left}px ${origin.top + origin.height / 2 - r.top}px`;
    } else {
      dialog.style.transformOrigin = "50% 0";
    }

    if (open) {
      inputRef.current?.focus();
      const from = first.current;
      first.current = false;
      animate(overlay, { opacity: from ? [0, 1] : 1 }, { duration: 0.2, ease: "easeOut" });
      if (reduce) {
        animate(dialog, { opacity: from ? [0, 1] : 1 }, { duration: 0.15 });
      } else {
        animate(
          dialog,
          {
            opacity: from ? [0, 1] : 1,
            scale: from ? [0.94, 1] : 1,
            filter: from ? ["blur(8px)", "blur(0px)"] : "blur(0px)",
          },
          SPRING
        );
      }
    } else {
      animate(overlay, { opacity: 0 }, { duration: 0.18, ease: "easeIn" });
      const exit = reduce
        ? animate(dialog, { opacity: 0 }, { duration: 0.12 })
        : animate(dialog, { opacity: 0, scale: 0.94, filter: "blur(8px)" }, { ...SPRING, duration: 0.3 });
      exit.then(onExited);
      return () => exit.stop();
    }
  }, [open, origin, onExited]);

  const results = useMemo(() => (docs ? search(docs, query) : []), [docs, query]);

  useEffect(() => setActive(0), [query]);
  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (r: Result) => {
    onClose();
    router.push(r.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[active]) go(results[active]);
  };

  return (
    <div ref={overlayRef} className="search-overlay" onMouseDown={onClose} style={{ pointerEvents: open ? undefined : "none" }}>
      <div
        ref={dialogRef}
        className="search-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Buscar no conteúdo"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="search-input-row">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar: IDOR, JWT, Semgrep, STRIDE…"
            aria-label="Termo de busca"
          />
          <kbd>Esc</kbd>
        </div>
        {query && (
          <ul ref={listRef} className="search-results">
            {docs === null && <li className="search-empty">Carregando índice…</li>}
            {docs && results.length === 0 && <li className="search-empty">Nada encontrado para “{query}”.</li>}
            {results.map((r, i) => (
              <li key={r.href + i}>
                <a
                  href={basePath + r.href}
                  className={i === active ? "active" : undefined}
                  onMouseEnter={() => setActive(i)}
                  onClick={(e) => {
                    e.preventDefault();
                    go(r);
                  }}
                >
                  <span className="search-section">{r.doc.section}</span>
                  <span className="search-title">
                    {r.doc.title}
                    {r.heading && r.href.includes("#") && <span className="search-heading"> › {r.heading}</span>}
                  </span>
                  {r.snippet && <span className="search-snippet">{r.snippet}</span>}
                </a>
              </li>
            ))}
          </ul>
        )}
        {!query && (
          <p className="search-hint">
            Digite para buscar em títulos, seções e texto. Use <kbd>↑</kbd> <kbd>↓</kbd> e <kbd>Enter</kbd>.
          </p>
        )}
      </div>
    </div>
  );
}

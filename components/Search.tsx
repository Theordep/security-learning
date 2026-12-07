"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { animate } from "motion";
import { SPRING, prefersReducedMotion } from "@/lib/motion";
import { search, type SearchDoc, type SearchResult } from "@/lib/search";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const LISTBOX_ID = "search-listbox";
const optionId = (i: number) => `search-option-${i}`;
let indexPromise: Promise<SearchDoc[]> | null = null;

function loadIndex() {
  indexPromise ??= fetch(`${basePath}/search-index.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`Índice de busca indisponível (HTTP ${r.status})`);
      return r.json() as Promise<SearchDoc[]>;
    })
    .catch((err) => {
      indexPromise = null; // permite tentar de novo na próxima abertura
      throw err;
    });
  return indexPromise;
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
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const openerRef = useRef<HTMLElement | null>(null);
  const router = useRouter();

  useEffect(() => {
    loadIndex().then(setDocs).catch(() => setLoadError(true));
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
      // Guarda quem abriu a busca para devolver o foco ao fechar.
      if (first.current && document.activeElement instanceof HTMLElement) openerRef.current = document.activeElement;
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
      openerRef.current?.focus({ preventScroll: true });
      animate(overlay, { opacity: 0 }, { duration: 0.18, ease: "easeIn" });
      const exit = reduce
        ? animate(dialog, { opacity: 0 }, { duration: 0.12 })
        : animate(dialog, { opacity: 0, scale: 0.94, filter: "blur(8px)" }, { ...SPRING, duration: 0.3 });
      exit.then(onExited);
      return () => exit.stop();
    }
  }, [open, origin, onExited]);

  const results = useMemo(() => (docs ? search(docs, query) : []), [docs, query]);

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (r: SearchResult) => {
    onClose();
    router.push(r.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // O único ponto focável do diálogo é o campo de busca (os resultados são navegados
    // com as setas, no padrão combobox), então prender o foco é manter o Tab nele.
    if (e.key === "Tab") {
      e.preventDefault();
      inputRef.current?.focus();
    } else if (e.key === "Escape") onClose();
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
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Buscar: IDOR, JWT, Semgrep, STRIDE…"
            aria-label="Termo de busca"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={results.length > 0}
            aria-controls={LISTBOX_ID}
            aria-activedescendant={results[active] ? optionId(active) : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>Esc</kbd>
        </div>
        {query && (
          <>
            <p className="search-status" role="status" aria-live="polite">
              {loadError
                ? "Não foi possível carregar a busca. Feche e tente de novo."
                : docs === null
                  ? "Carregando índice…"
                  : results.length === 0
                    ? `Nada encontrado para “${query}”.`
                    : `${results.length} resultado${results.length > 1 ? "s" : ""}`}
            </p>
            <ul ref={listRef} id={LISTBOX_ID} className="search-results" role="listbox" aria-label="Resultados">
              {results.map((r, i) => (
                <li key={r.href + i} role="presentation">
                  <a
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === active}
                    tabIndex={-1}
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
          </>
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

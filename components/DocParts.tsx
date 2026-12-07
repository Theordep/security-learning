"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { TocItem } from "@/lib/markdown";
import { toggleStudied, useStudied } from "@/lib/progress";
import { animate } from "motion";
import { SPRING, prefersReducedMotion } from "@/lib/motion";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** Conteúdo renderizado do Markdown, com navegação client-side e botão de copiar código. */
export function Article({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    for (const pre of root.querySelectorAll("pre")) {
      if (pre.querySelector(".copy-btn")) continue;
      const btn = document.createElement("button");
      btn.className = "copy-btn";
      btn.type = "button";
      btn.textContent = "Copiar";
      btn.addEventListener("click", async () => {
        await navigator.clipboard.writeText(pre.querySelector("code")?.innerText ?? "");
        btn.textContent = "Copiado";
        setTimeout(() => (btn.textContent = "Copiar"), 1500);
      });
      pre.appendChild(btn);
    }
  }, [html]);

  const onClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute("href");
    if (!href || !href.startsWith("/") || a.target) return;
    e.preventDefault();
    router.push(basePath && href.startsWith(basePath) ? href.slice(basePath.length) || "/" : href);
  };

  return <div ref={ref} className="prose" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Índice "Nesta página": um indicador desliza com mola até a seção visível. */
export function Toc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const indicatorRef = useRef<HTMLLIElement>(null);
  const placed = useRef(false);

  useEffect(() => {
    const headings = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => !!el);
    const onScroll = () => {
      let current: string | null = headings[0]?.id ?? null;
      for (const h of headings) {
        if (h.getBoundingClientRect().top < 120) current = h.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);

  useEffect(() => {
    const list = listRef.current;
    const ind = indicatorRef.current;
    if (!list || !ind || !active) return;
    const li = list.querySelector<HTMLElement>(`li[data-id="${CSS.escape(active)}"]`);
    if (!li) return;
    const target = { y: li.offsetTop, height: li.offsetHeight, opacity: 1 };
    if (!placed.current || prefersReducedMotion()) {
      animate(ind, target, { duration: 0 });
      placed.current = true;
    } else {
      animate(ind, target, SPRING);
    }
  }, [active]);

  if (items.length === 0) return null;
  return (
    <nav className="toc" aria-label="Nesta página">
      <p className="toc-title">Nesta página</p>
      <ul ref={listRef}>
        <li ref={indicatorRef} className="toc-indicator" aria-hidden="true" />
        {items.map((i) => (
          <li key={i.id} data-id={i.id} className={`toc-d${i.depth}${active === i.id ? " active" : ""}`}>
            <a href={`#${i.id}`}>{i.text}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function StudiedButton({ slug }: { slug: string }) {
  const studied = useStudied().includes(slug);
  return (
    <button
      className={`studied-btn${studied ? " done" : ""}`}
      onClick={() => toggleStudied(slug)}
      aria-pressed={studied}
    >
      <span className="studied-check" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24">
          <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {studied ? "Estudado" : "Marcar como estudado"}
    </button>
  );
}

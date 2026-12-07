"use client";

import { useSyncExternalStore } from "react";
import { prefersReducedMotion } from "@/lib/motion";

type Theme = "light" | "dark";

/** Tema atual, lido do atributo data-theme do <html> (definido antes da pintura no layout). */
function useTheme(): Theme | null {
  return useSyncExternalStore(
    (cb) => {
      const obs = new MutationObserver(cb);
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      return () => obs.disconnect();
    },
    () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
    () => null
  );
}

export function ThemeToggle() {
  const theme = useTheme();

  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    // Evita um salto brusco de brilho: as cores fazem uma transição curta entre os temas.
    if (!prefersReducedMotion()) {
      root.classList.add("theme-transition");
      window.setTimeout(() => root.classList.remove("theme-transition"), 400);
    }
    root.dataset.theme = next;
    try {
      localStorage.setItem("sl:theme", next);
    } catch {
      // armazenamento bloqueado: o tema vale só para esta visita
    }
  };

  const label =
    theme === "dark" ? "Ativar tema claro" : theme === "light" ? "Ativar tema escuro" : "Alternar tema claro/escuro";

  return (
    <button className="icon-btn theme-btn" onClick={toggle} aria-label={label} title={label}>
      <svg className="icon-moon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
      </svg>
      <svg className="icon-sun" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.9" />
        <path
          d="M12 2.5v2m0 15v2M5.3 5.3l1.4 1.4m10.6 10.6 1.4 1.4M2.5 12h2m15 0h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

"use client";

import { useSyncExternalStore } from "react";

// Progresso de estudo salvo no navegador (localStorage), sem backend.
const KEY = "sl:studied";
const EVENT = "sl:studied-change";
const EMPTY: string[] = [];

let cache: { raw: string | null; value: string[] } = { raw: null, value: EMPTY };

function read(): string[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cache.raw) {
    let value: string[] = EMPTY;
    try {
      const parsed = JSON.parse(raw ?? "[]");
      if (Array.isArray(parsed)) value = parsed.filter((s): s is string => typeof s === "string");
    } catch {
      value = EMPTY;
    }
    cache = { raw, value };
  }
  return cache.value;
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useStudied(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function toggleStudied(slug: string) {
  const current = read();
  const next = current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug];
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

export function resetStudied() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

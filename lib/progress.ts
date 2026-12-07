"use client";

import { useSyncExternalStore } from "react";

// Progresso de estudo salvo no navegador (localStorage), sem backend.
// Se o armazenamento estiver bloqueado (modo privado restrito, cookies desativados,
// iframe com sandbox), acessar localStorage lança SecurityError. Nesse caso o progresso
// fica só em memória: o site continua funcionando, apenas sem lembrar entre visitas.
const KEY = "sl:studied";
const EVENT = "sl:studied-change";
const EMPTY: string[] = [];

let memory: string | null = null; // usado quando o localStorage não está disponível
let cache: { raw: string | null; value: string[] } = { raw: null, value: EMPTY };

function getRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return memory;
  }
}

function setRaw(value: string | null) {
  memory = value;
  try {
    if (value === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, value);
  } catch {
    // sem persistência: o valor fica em `memory`
  }
}

/** Aceita só um array de strings; qualquer outra coisa vira lista vazia. */
export function parseStudied(raw: string | null): string[] {
  try {
    const parsed = JSON.parse(raw ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === "string") : EMPTY;
  } catch {
    return EMPTY;
  }
}

function read(): string[] {
  const raw = getRaw();
  if (raw !== cache.raw) cache = { raw, value: parseStudied(raw) };
  return cache.value;
}

function write(next: string[]) {
  setRaw(next.length ? JSON.stringify(next) : null);
  window.dispatchEvent(new Event(EVENT));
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
  write(current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug]);
}

export function resetStudied() {
  write([]);
}

export function getStudied(): string[] {
  return read();
}

/** Substitui o progresso (usado pela importação). */
export function setStudied(slugs: string[]) {
  write([...new Set(slugs)]);
}

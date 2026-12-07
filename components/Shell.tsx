"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { animate, type AnimationPlaybackControls } from "motion";
import type { ClientNav } from "@/lib/content";
import { SPRING, SPRING_MOMENTUM, VelocityTracker, prefersReducedMotion, project, rubberband } from "@/lib/motion";
import { Sidebar } from "./Sidebar";
import { Search } from "./Search";
import { ThemeToggle } from "./ThemeToggle";

const MOBILE = "(max-width: 900px)";

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

export function Shell({ tree, children }: { tree: ClientNav[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  // ---------- Busca (Spotlight) ----------
  const [search, setSearch] = useState<{ open: boolean; mounted: boolean; origin: DOMRect | null }>({
    open: false,
    mounted: false,
    origin: null,
  });
  const triggerRef = useRef<HTMLButtonElement>(null);

  const openSearch = useCallback((fromTrigger: boolean) => {
    setSearch({
      open: true,
      mounted: true,
      origin: fromTrigger ? (triggerRef.current?.getBoundingClientRect() ?? null) : null,
    });
  }, []);
  const closeSearch = useCallback(() => setSearch((s) => ({ ...s, open: false })), []);
  const searchExited = useCallback(() => setSearch((s) => (s.open ? s : { ...s, mounted: false })), []);

  // ---------- Menu lateral (gaveta arrastável no celular) ----------
  const [menuOpen, setMenuOpen] = useState(false);
  const mobile = useMediaQuery(MOBILE);
  // Ao cruzar o breakpoint, o menu começa fechado (ajuste durante o render, sem efeito).
  const [prevMobile, setPrevMobile] = useState(mobile);
  if (prevMobile !== mobile) {
    setPrevMobile(mobile);
    setMenuOpen(false);
  }
  const sidebarRef = useRef<HTMLElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const x = useRef(0);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const isMobile = useRef(false);
  // Espelhos do estado para os handlers de teclado e de gesto, atualizados fora do render.
  const menuOpenRef = useRef(menuOpen);
  const searchOpenRef = useRef(search.open);
  useEffect(() => {
    menuOpenRef.current = menuOpen;
    searchOpenRef.current = search.open;
  }, [menuOpen, search.open]);

  const width = () => sidebarRef.current?.offsetWidth ?? 300;

  const apply = useCallback((value: number) => {
    x.current = value;
    const sb = sidebarRef.current;
    const scrim = scrimRef.current;
    if (!sb || !scrim) return;
    if (!isMobile.current) {
      sb.style.transform = "";
      scrim.style.opacity = "";
      return;
    }
    sb.style.transform = `translate3d(${value}px,0,0)`;
    scrim.style.opacity = String(Math.min(1, Math.max(0, 1 + value / width())));
  }, []);

  const settle = useCallback(
    (open: boolean, velocity = 0) => {
      anim.current?.stop();
      setMenuOpen(open);
      const target = open ? 0 : -width();
      if (prefersReducedMotion()) {
        apply(target);
        return;
      }
      // Partimos sempre do valor que está na tela, levando junto a velocidade do dedo.
      anim.current = animate(x.current, target, {
        ...(Math.abs(velocity) > 300 ? SPRING_MOMENTUM : SPRING),
        velocity,
        onUpdate: apply,
      });
    },
    [apply]
  );

  useEffect(() => {
    isMobile.current = mobile;
    anim.current?.stop();
    apply(mobile ? -width() : 0);
  }, [mobile, apply]);

  // Foco: ao abrir o menu, entra na sidebar; ao fechar, volta para o botão de menu
  // (se o foco estava dentro dela, ou se perdeu para o body quando ela ficou inert).
  const wasOpen = useRef(false);
  useEffect(() => {
    const sb = sidebarRef.current;
    if (!mobile || !sb) return;
    if (menuOpen && !wasOpen.current) {
      (sb.querySelector<HTMLElement>('[aria-current="page"]') ?? sb.querySelector<HTMLElement>("a"))?.focus({
        preventScroll: true,
      });
    } else if (!menuOpen && wasOpen.current) {
      const el = document.activeElement;
      if (!el || el === document.body || sb.contains(el)) menuBtnRef.current?.focus();
    }
    wasOpen.current = menuOpen;
  }, [menuOpen, mobile]);

  useEffect(() => {
    if (isMobile.current && x.current > -width()) settle(false);
  }, [pathname, settle]);

  // Arrastar para fechar: acompanha o dedo 1:1, resiste além da borda, projeta o momento ao soltar.
  useEffect(() => {
    const sb = sidebarRef.current;
    if (!sb) return;
    const tracker = new VelocityTracker();
    let start: { px: number; py: number; x: number; id: number } | null = null;
    let dragging = false;
    let moved = false;

    const down = (e: PointerEvent) => {
      if (!isMobile.current || e.button !== 0) return;
      anim.current?.stop(); // agarrar no meio do movimento: interrompe e segue daqui
      start = { px: e.clientX, py: e.clientY, x: x.current, id: e.pointerId };
      dragging = false;
      moved = false;
      tracker.reset();
      tracker.add(e.clientX);
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.px;
      const dy = e.clientY - start.py;
      if (!dragging) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          start = null; // é rolagem vertical: desiste do gesto
          if (x.current !== 0 && x.current !== -width()) settle(menuOpenRef.current);
          return;
        }
        if (Math.abs(dx) < 10) return;
        dragging = true;
        moved = true;
        sb.setPointerCapture(e.pointerId);
      }
      tracker.add(e.clientX);
      const raw = start.x + dx;
      apply(raw > 0 ? rubberband(raw, width()) : Math.max(raw, -width()));
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      start = null;
      if (!dragging) return;
      dragging = false;
      const v = tracker.velocity();
      const projected = x.current + project(v);
      settle(projected > -width() / 2, v);
    };
    const click = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };

    sb.addEventListener("pointerdown", down);
    sb.addEventListener("pointermove", move);
    sb.addEventListener("pointerup", up);
    sb.addEventListener("pointercancel", up);
    sb.addEventListener("click", click, true);
    return () => {
      sb.removeEventListener("pointerdown", down);
      sb.removeEventListener("pointermove", move);
      sb.removeEventListener("pointerup", up);
      sb.removeEventListener("pointercancel", up);
      sb.removeEventListener("click", click, true);
    };
  }, [apply, settle]);

  // ---------- Atalhos e rolagem ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (searchOpenRef.current) closeSearch();
        else openSearch(false);
      } else if (e.key === "/" && !isTyping(e.target) && !searchOpenRef.current) {
        e.preventDefault();
        openSearch(false);
      } else if (e.key === "Escape" && menuOpenRef.current) {
        settle(false);
      }
    };
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [openSearch, closeSearch, settle]);

  return (
    <>
      <header className={`topbar${scrolled ? " scrolled" : ""}`}>
        <button
          ref={menuBtnRef}
          className="icon-btn menu-btn"
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          onClick={() => settle(!menuOpen)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 24 24">
              <path
                d="M12 2.5 4.5 5.4v5.8c0 4.9 3.2 9.1 7.5 10.6 4.3-1.5 7.5-5.7 7.5-10.6V5.4L12 2.5Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="brand-name">Segurança de Aplicações</span>
        </Link>
        <button ref={triggerRef} className="search-trigger" onClick={() => openSearch(true)}>
          <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.2" />
            <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <span>Buscar</span>
          <kbd>Ctrl K</kbd>
        </button>
        <ThemeToggle />
      </header>

      <div
        ref={scrimRef}
        className={`sidebar-scrim${menuOpen ? " open" : ""}`}
        onClick={() => settle(false)}
        aria-hidden="true"
      />
      <aside
        ref={sidebarRef}
        id="sidebar"
        className="sidebar"
        aria-label="Navegação"
        // Fechada no celular, a sidebar fica fora da tela: inert tira ela da ordem do Tab
        // e da árvore de acessibilidade.
        inert={mobile && !menuOpen}
      >
        <Sidebar tree={tree} />
      </aside>

      <div className="page">{children}</div>

      {search.mounted && (
        <Search open={search.open} origin={search.origin} onClose={closeSearch} onExited={searchExited} />
      )}
    </>
  );
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
}

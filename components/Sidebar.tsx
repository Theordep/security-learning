"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ClientNav } from "@/lib/content";
import { useStudied } from "@/lib/progress";

function currentSlug(pathname: string) {
  return pathname.replace(/^\/+|\/+$/g, "");
}

function contains(node: ClientNav, slug: string): boolean {
  return node.slug === slug || slug.startsWith(node.slug + "/");
}

function countPages(node: ClientNav): string[] {
  return [node.slug, ...node.children.flatMap(countPages)];
}

export function Sidebar({ tree }: { tree: ClientNav[] }) {
  const pathname = usePathname();
  const slug = currentSlug(pathname);
  const studied = useStudied();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [slug]);

  return (
    <nav ref={navRef} className="sidebar-nav">
      <Link href="/" className={`side-home${slug === "" ? " active" : ""}`}>
        Início
      </Link>
      {tree.map((section) => {
        const pages = countPages(section);
        const done = pages.filter((p) => studied.includes(p)).length;
        return (
          <div key={section.slug} className="side-section">
            <div className="side-section-head">
              <Link
                href={section.href}
                className={`side-section-title${slug === section.slug ? " active" : ""}`}
                aria-current={slug === section.slug ? "page" : undefined}
              >
                {section.title}
              </Link>
              <span className="side-count" title="Páginas estudadas nesta seção">
                {done}/{pages.length}
              </span>
            </div>
            <ul>
              {section.children.map((child) => (
                <Item key={child.slug} node={child} slug={slug} studied={studied} />
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function Item({ node, slug, studied }: { node: ClientNav; slug: string; studied: string[] }) {
  const active = node.slug === slug;
  const hasChildren = node.children.length > 0;
  const inside = contains(node, slug);
  const [open, setOpen] = useState(inside);
  // Ao navegar para dentro deste grupo, ele abre. Ajuste feito durante o render,
  // como recomenda a documentação do React, em vez de um setState dentro de efeito.
  const [prevInside, setPrevInside] = useState(inside);
  if (inside !== prevInside) {
    setPrevInside(inside);
    if (inside) setOpen(true);
  }

  return (
    <li>
      <div className={`side-item${active ? " active" : ""}`}>
        <Link href={node.href} aria-current={active ? "page" : undefined}>
          <span className={`side-dot${studied.includes(node.slug) ? " done" : ""}`} aria-hidden="true" />
          <span className="side-label">{node.title}</span>
        </Link>
        {hasChildren && (
          <button
            className={`side-toggle${open ? " open" : ""}`}
            aria-label={open ? `Recolher ${node.title}` : `Expandir ${node.title}`}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>
      {hasChildren && open && (
        <ul className="side-sub">
          {node.children.map((c) => (
            <Item key={c.slug} node={c} slug={slug} studied={studied} />
          ))}
        </ul>
      )}
    </li>
  );
}

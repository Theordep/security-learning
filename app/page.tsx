import Link from "next/link";
import { getFlatPages, getTree, type NavNode } from "@/lib/content";
import { OverallProgress, ProgressBar } from "@/components/HomeProgress";

const slugsOf = (n: NavNode): string[] => [n.slug, ...n.children.flatMap(slugsOf)];

export default function Home() {
  const tree = getTree();
  const all = getFlatPages().map((p) => p.slug);

  return (
    <main className="home">
      <section className="hero">
        <p className="hero-kicker">Guia de estudos</p>
        <h1>Segurança de aplicações para quem escreve código</h1>
        <p className="hero-lead">
          Do OWASP Top 10 aos testes automatizados de autorização: o vocabulário, as classes de bugs, as
          ferramentas e o fluxo para encontrar falhas no seu próprio código, incluindo o código gerado por IA.
        </p>
        <div className="hero-actions">
          <Link href="/comece-aqui" className="btn btn-primary">
            Começar a estudar
          </Link>
          <Link href="/fundamentos/owasp-top-10" className="btn">
            Ir para o OWASP Top 10
          </Link>
        </div>
        <OverallProgress slugs={all} />
      </section>

      <section className="sections-grid" aria-label="Seções">
        {tree.map((s, i) => {
          const slugs = slugsOf(s);
          return (
            <Link key={s.slug} href={s.href} className="section-card">
              <span className="section-num">{String(i + 1).padStart(2, "0")}</span>
              <span className="section-title">{s.title}</span>
              {s.description && <span className="section-desc">{s.description}</span>}
              <span className="section-topics">
                {s.children
                  .slice(0, 4)
                  .map((c) => c.short ?? c.title)
                  .join(" · ")}
                {s.children.length > 4 ? " · …" : ""}
              </span>
              <ProgressBar slugs={slugs} label={`Progresso da seção ${s.title}`} />
            </Link>
          );
        })}
      </section>
    </main>
  );
}

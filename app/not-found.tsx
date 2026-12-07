import Link from "next/link";

export default function NotFound() {
  return (
    <main className="home">
      <section className="hero">
        <p className="hero-kicker">404</p>
        <h1>Página não encontrada</h1>
        <p className="hero-lead">O endereço não existe ou a página mudou de lugar. Use a busca (Ctrl K) ou volte ao início.</p>
        <div className="hero-actions">
          <Link href="/" className="btn btn-primary">
            Voltar ao início
          </Link>
        </div>
      </section>
    </main>
  );
}

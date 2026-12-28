import Link from "next/link";
import { HeroMotion } from "@/components/hero-motion";
import { getHomeOverview } from "@/lib/api/home";

export default async function HomePage() {
  const overview = await getHomeOverview();
  const featured = overview.featuredLabs[0];
  return (
    <main>
      <section className="hero hero-home">
        <div className="shell hero-layout">
          <div className="hero-copy">
            <p className="eyebrow hero-enter"><span className="status-dot" /> Le terrain d’entraînement cyber en français</p>
            <h1 className="hero-enter">La cybersécurité<br /><span>se pratique.</span></h1>
            <p className="hero-lede hero-enter">Entre dans un lab isolé, enquête sur une vraie faille et avance à ton rythme. Tes premiers défis sont à portée de clic.</p>
            <div className="hero-actions hero-enter">
              <Link className="button button-primary button-large" href="/labs">Explorer les labs <span aria-hidden="true">↗</span></Link>
              <Link className="text-link" href="/inscription">Créer mon compte <span aria-hidden="true">→</span></Link>
            </div>
            <div className="hero-proof hero-enter"><span className="proof-avatars" aria-hidden="true"><i>N</i><i>B</i><i>M</i></span><span>Une communauté qui apprend en pratiquant</span></div>
          </div>
          <div className="hero-visual" aria-label="Visualisation en profondeur d’un laboratoire SecurLab">
            <div className="visual-glow" />
            <div className="scene-ring scene-ring-one" aria-hidden="true" />
            <div className="scene-ring scene-ring-two" aria-hidden="true" />
            <div className="cyber-cube" aria-hidden="true">
              <i className="cube-face cube-front">&lt;/&gt;</i><i className="cube-face cube-back">01</i>
              <i className="cube-face cube-right">SQL</i><i className="cube-face cube-left">LAB</i>
              <i className="cube-face cube-top">S</i><i className="cube-face cube-bottom">✦</i>
            </div>
            <div className="terminal-card">
              <div className="terminal-top"><div className="window-dots"><i /><i /><i /></div><span>securlab — espace de pratique</span><span className="terminal-lock">◈ isolé</span></div>
              <div className="terminal-body">
                <p className="terminal-line"><span className="terminal-muted">élève@securlab</span>:~$ ouvrir le catalogue</p>
                <p className="terminal-line terminal-success">✓ Environnement d’entraînement prêt</p>
                <div className="terminal-challenge terminal-line"><div><span className="terminal-label">LAB · INJECTION SQL</span><strong>Connexion de la boutique</strong></div><span className="level-pill">Très facile</span></div>
                <p className="terminal-line"><span className="terminal-muted">élève@securlab</span>:~$ apprendre en pratiquant<span className="cursor">▋</span></p>
              </div>
              <div className="terminal-bottom"><span><i className="tiny-dot" /> bac à sable temporaire</span><span>guidé en français</span></div>
            </div>
            <div className="floating-note"><span className="note-icon">✦</span><span><strong>À toi de trouver</strong><small>Des indices, jamais la réponse</small></span></div>
            <div className="depth-chip depth-chip-top"><span className="chip-pulse" /> LIVE LAB <b>01</b></div>
            <div className="depth-chip depth-chip-bottom"><span>+100</span><small>points à gagner</small></div>
          </div>
          <HeroMotion />
        </div>
        <div className="hero-bottom-line" />
      </section>

      <section className="home-next shell" aria-label="Explorer SecurLab">
        <div><p className="eyebrow">Ton espace de pratique</p><h2>Un défi après l’autre.<br /><span>À ta façon.</span></h2></div>
        <p>Choisis ton prochain terrain d’entraînement : découvre les défis ou rejoins celles et ceux qui progressent déjà.</p>
        <div className="home-next-links"><Link href="/labs">Parcourir le catalogue <span aria-hidden="true">↗</span></Link><Link href="/classement">Voir le classement <span aria-hidden="true">↗</span></Link></div>
      </section>
      <section className="shell home-preview" aria-label="Aperçu du catalogue et du classement">
        <article className="home-preview-lab"><div><p className="eyebrow">À découvrir</p><h2>{featured.title}</h2><p>Injection SQL · Très facile · {featured.points} points</p></div><Link className="text-link" href={`/labs/${featured.id}`}>Voir ce lab <span aria-hidden="true">↗</span></Link></article>
        <article className="home-preview-rank"><div className="preview-rank-heading"><div><p className="eyebrow">La communauté</p><h2>Le classement</h2></div><Link className="text-link" href="/classement">Tout voir <span aria-hidden="true">↗</span></Link></div>{overview.leaderboard.slice(0, 2).map((user) => <div className="preview-rank-row" key={user.username}><span className="rank">{String(user.rank).padStart(2, "0")}</span><strong>{user.username}</strong><span>{user.points.toLocaleString("fr-FR")} pts</span></div>)}</article>
      </section>
    </main>
  );
}

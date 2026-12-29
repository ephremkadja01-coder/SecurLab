import Link from "next/link";
import { HeroScene } from "@/components/hero-scene";
import { LabTiles } from "@/components/lab-tiles";
import { getHomeOverview, getLabs } from "@/lib/api/home";

export default async function HomePage() {
  const [overview, labs] = await Promise.all([getHomeOverview(), getLabs()]);
  const selectedLab = labs[0];

  return (
    <main id="main-content" className="page-home">
      <section className="hero hero-home">
        <div className="shell hero-intro">
          <h1>Apprends à défendre <br className="hero-desktop-break" />en pratiquant la <span>cybersécurité</span></h1>
          <div className="hero-summary">
            <p>Explore les mécanismes d’attaque dans des laboratoires conçus pour apprendre à mieux protéger les applications.</p>
            <Link className="button button-cyan button-large" href="/labs">Ouvrir un lab</Link>
          </div>
        </div>

        <div className="shell hero-machine">
          <p className="securlab-word" aria-label="Securlab">SECURLAB</p>
          <HeroScene labs={labs} leaderboard={overview.leaderboard} />
        </div>
      </section>

      <section className="shell method-section" aria-labelledby="method-title">
        <div className="method-copy">
          <h2 id="method-title">Entraîne-toi à défendre une application.</h2>
          <p>Chaque exercice te place devant un comportement à examiner. Tu testes une hypothèse, observes le résultat et découvres comment renforcer la protection.</p>
          <Link className="button button-cyan" href="/parcours">Découvrir le parcours</Link>
        </div>
        <div className="method-terminal" aria-label="Terminal de présentation du lab sélectionné">
          <p className="terminal-line"><span>$</span> ouvrir le dossier</p>
          <p className="terminal-line">{selectedLab?.title ?? "Catalogue de pratique"}</p>
          <p className="terminal-line"><span>$</span> examiner la difficulté</p>
          <p className="terminal-line">{selectedLab?.difficulty.replaceAll("_", " ") ?? "À définir"}</p>
          <p className="terminal-line"><span>$</span> préparer la session isolée</p>
        </div>
      </section>

      <section className="shell labs-section" aria-labelledby="labs-title">
        <h2 id="labs-title">Choisis ton terrain d’entraînement</h2>
        <LabTiles labs={labs} />
      </section>

      <section className="final-cta" aria-labelledby="final-cta-title">
        <div className="shell final-cta-inner">
          <h2 id="final-cta-title">Prêt à mettre tes réflexes à l’épreuve ?</h2>
          <Link className="button button-dark" href="/inscription">Commencer</Link>
        </div>
        </section>
    </main>
  );
}

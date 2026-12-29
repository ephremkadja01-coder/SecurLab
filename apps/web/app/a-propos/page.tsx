import Link from "next/link";
import { PageFooterActions } from "@/components/page-footer-actions";

export const metadata = { title: "À propos" };

export default function AboutPage() {
  return (
    <main id="main-content" className="content-page">
      <div className="shell">
        <h1>La cybersécurité se pratique <span>en sécurité.</span></h1>
        <p className="content-lede">Securlab propose un espace d’apprentissage guidé pour comprendre les failles web et les moyens de s’en protéger.</p>
        <div className="content-copy">
          <h2>Apprendre dans un cadre encadré</h2>
          <p>Les exercices sont conçus pour l’apprentissage et s’exécutent dans des laboratoires isolés. Ils aident à faire le lien entre un comportement observé et une mesure de protection.</p>
          <h2>Comprendre avant de corriger</h2>
          <p>Les consignes invitent à formuler une hypothèse, à l’examiner dans le lab et à retenir le réflexe défensif correspondant.</p>
        </div>
        <Link className="button button-cyan" href="/labs">Découvrir les labs</Link>
        <PageFooterActions />
      </div>
    </main>
  );
}

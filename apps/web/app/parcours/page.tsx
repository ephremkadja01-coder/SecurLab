import { LabTiles } from "@/components/lab-tiles";
import { PageFooterActions } from "@/components/page-footer-actions";
import { getLabs } from "@/lib/api/home";

export const metadata = { title: "Parcours" };

export default async function ParcoursPage() {
  const labs = await getLabs();
  return (
    <main id="main-content" className="content-page">
      <div className="shell">
        <h1>Apprendre à défendre, <span>par la pratique.</span></h1>
        <p className="content-lede">Le parcours t’aide à observer le comportement d’une application, à comprendre une faiblesse et à appliquer un geste défensif.</p>
        <section className="method-section content-method" aria-label="Méthode de pratique">
          <div className="method-copy">
            <h2>Observe avant d’agir.</h2>
            <p>Lis les réponses du laboratoire, compare-les à ce que tu attends et repère le comportement qui mérite une enquête.</p>
          </div>
          <div className="method-copy">
            <h2>Vérifie puis protège.</h2>
            <p>Teste une hypothèse dans un environnement isolé, puis relie ton observation à une correction adaptée.</p>
          </div>
        </section>
        <h2 className="content-subheading">Choisis ton terrain d’entraînement</h2>
        <LabTiles labs={labs} />
        <PageFooterActions />
      </div>
    </main>
  );
}

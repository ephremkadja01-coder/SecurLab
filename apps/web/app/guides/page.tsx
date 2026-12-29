import { LabTiles } from "@/components/lab-tiles";
import { PageFooterActions } from "@/components/page-footer-actions";
import { getLabs } from "@/lib/api/home";

export const metadata = { title: "Guides" };

export default async function GuidesPage() {
  const labs = await getLabs();
  return (
    <main id="main-content" className="content-page">
      <div className="shell">
        <h1>Des repères pour <span>mieux protéger.</span></h1>
        <p className="content-lede">Parcours les objectifs et les prérequis des laboratoires pour choisir un sujet à étudier.</p>
        <LabTiles labs={labs} descriptionFor={(lab) => lab.objectives[0] ?? lab.scenario} />
        <PageFooterActions />
      </div>
    </main>
  );
}

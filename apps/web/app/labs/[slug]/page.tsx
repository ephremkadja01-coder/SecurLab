import Link from "next/link";
import { notFound } from "next/navigation";
import { LabWorkbench } from "@/components/lab-workbench";
import { HomeReturnLink } from "@/components/home-return-link";
import { getLab, getLabs } from "@/lib/api/home";
import { difficulties, labCategories } from "@/lib/i18n/fr";

export async function generateStaticParams() {
  const labs = await getLabs();
  return labs.map((lab) => ({ slug: lab.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lab = await getLab(slug);
  return { title: lab ? `${lab.title} — Lab` : "Lab introuvable" };
}

export default async function LabDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lab = await getLab(slug);
  if (!lab) notFound();
  const category = labCategories.find((item) => item.value === lab.category)?.label ?? lab.category;
  const difficulty = difficulties.find((item) => item.value === lab.difficulty)?.label ?? lab.difficulty;

  return (
    <main id="main-content" className="detail-page">
      <div className="shell">
        <HomeReturnLink />
        <Link className="detail-back" href="/labs">Retour au catalogue</Link>
        <header className="detail-heading">
          <div><p className="eyebrow">Dossier / {category} · {difficulty}</p><h1>{lab.title}</h1><p>{lab.scenario}</p></div>
          <div className="detail-facts"><span>{lab.points} pts</span><span>{lab.durationMinutes} min</span><span>{lab.solves} résolutions</span></div>
        </header>
        <div className="detail-grid">
          <div className="detail-main-column">
            <section className="detail-panel"><p className="eyebrow">Objectifs d’apprentissage</p><h2>Comprendre par l’observation.</h2><ul>{lab.objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul></section>
            <section className="detail-panel"><p className="eyebrow">Point de départ</p><h2>Prérequis</h2><ul>{lab.prerequisites.map((prerequisite) => <li key={prerequisite}>{prerequisite}</li>)}</ul></section>
            <section className="detail-panel detail-safety"><span className="safety-mark" aria-hidden="true">01</span><div><p className="eyebrow">Cadre d’entraînement</p><h2>Un terrain isolé</h2><p>Ce défi est prévu pour un bac à sable temporaire. N’exécute les manipulations que dans l’environnement de pratique SecurLab.</p></div></section>
          </div>
          <aside className="detail-aside"><LabWorkbench slug={lab.id} availability={lab.status} /></aside>
        </div>
      </div>
    </main>
  );
}

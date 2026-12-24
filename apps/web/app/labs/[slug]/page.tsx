import Link from "next/link";
import { notFound } from "next/navigation";
import { LabWorkbench } from "@/components/lab-workbench";
import { getLab, getLabs } from "@/lib/api/home";
import { difficulties, labCategories } from "@/lib/i18n/fr";

export async function generateStaticParams() {
  const labs = await getLabs();
  return labs.map((lab) => ({ slug: lab.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lab = await getLab(slug);
  return { title: lab ? `${lab.title} — SecurLab` : "Lab introuvable — SecurLab" };
}

export default async function LabDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lab = await getLab(slug);
  if (!lab) notFound();

  return <main className="lab-detail-page"><div className="shell"><Link className="detail-back" href="/labs">← Retour au catalogue</Link><div className="lab-detail-grid"><section className="lab-detail-main"><p className="eyebrow">{labCategories.find((item) => item.value === lab.category)?.label} · {difficulties.find((item) => item.value === lab.difficulty)?.label}</p><h1>{lab.title}</h1><p className="detail-lede">{lab.scenario}</p><div className="detail-panel"><p className="eyebrow">Objectifs</p><h2>Comprendre la faille par l’observation.</h2><ul>{lab.objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul></div><div className="detail-panel"><p className="eyebrow">Prérequis</p><ul>{lab.prerequisites.map((prerequisite) => <li key={prerequisite}>{prerequisite}</li>)}</ul></div><div className="detail-panel detail-safety"><span className="safety-icon" aria-hidden="true">◈</span><div><strong>Un terrain isolé</strong><p>Le défi est conçu pour être exécuté dans un bac à sable temporaire et contrôlé.</p></div></div></section><aside className="lab-detail-aside"><div className="detail-stat"><span>Difficulté</span><strong>{difficulties.find((item) => item.value === lab.difficulty)?.label}</strong></div><div className="detail-stat"><span>Points</span><strong>{lab.points} pts</strong></div><div className="detail-stat"><span>Temps estimé</span><strong>{lab.durationMinutes} min</strong></div><div className="detail-stat"><span>Résolutions</span><strong>{lab.solves}</strong></div></aside></div><LabWorkbench slug={lab.id} availability={lab.status} /></div></main>;
}

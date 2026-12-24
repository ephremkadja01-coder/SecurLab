import Link from "next/link";
import { EmptyState } from "@/components/data-state";
import { getLabs } from "@/lib/api/home";
import { availabilityLabels, difficulties, labCategories } from "@/lib/i18n/fr";
import type { LabAvailability, LabCategory, Difficulty } from "@securlab/types";

type Search = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";
const statuses: { value: LabAvailability | ""; label: string }[] = [
  { value: "", label: "Tous les statuts" }, ...Object.entries(availabilityLabels).map(([value, label]) => ({ value: value as LabAvailability, label })),
];

export const metadata = { title: "Catalogue des labs — SecurLab" };

export default async function LabsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const categoryValue = first(search.category);
  const difficultyValue = first(search.difficulty);
  const statusValue = first(search.status);
  const category = labCategories.some((item) => item.value === categoryValue) ? categoryValue as LabCategory : "";
  const difficulty = difficulties.some((item) => item.value === difficultyValue) ? difficultyValue as Difficulty : "";
  const status = statuses.some((item) => item.value === statusValue) ? statusValue as LabAvailability | "" : "";
  const query = first(search.q);
  const items = await getLabs({ category, difficulty, status, query });

  return <main className="directory-page"><section className="directory-hero"><div className="shell"><p className="eyebrow">Le catalogue SecurLab</p><h1>Choisis ton prochain<br /><span>terrain de pratique.</span></h1><p>Des défis courts et progressifs pour comprendre les failles web en les explorant dans un cadre isolé.</p><div className="directory-stats"><span><b>{items.length}</b> labs affichés</span><span><b>8</b> catégories prévues</span><span><b>4</b> niveaux</span></div></div></section><section className="shell directory-content"><div className="directory-toolbar"><div><p className="eyebrow">Parcours les défis</p><h2>Labs disponibles</h2></div><span className="mock-label"><i /> Catalogue de démonstration</span></div><form className="catalog-filters" action="/labs" method="get"><label>Mot-clé<input name="q" type="search" defaultValue={query} placeholder="Ex. session, formulaire…" /></label><label>Catégorie<select name="category" defaultValue={category}><option value="">Toutes les catégories</option>{labCategories.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label><label>Difficulté<select name="difficulty" defaultValue={difficulty}><option value="">Tous les niveaux</option>{difficulties.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label><label>Statut<select name="status" defaultValue={status}>{statuses.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label><button className="button button-primary" type="submit">Filtrer</button><Link className="filter-reset" href="/labs">Effacer</Link></form>{items.length === 0 ? <EmptyState title="Aucun lab trouvé" detail="Essaie un autre mot-clé ou retire un filtre." /> : <div className="lab-grid directory-grid">{items.map((lab, index) => <article className="lab-card" key={lab.id}><div className={`lab-art lab-art-${index % 3 + 1}`} aria-hidden="true"><span className="art-index">{String(index + 1).padStart(2, "0")}</span><span className="art-symbol">{index % 3 === 0 ? "⌁" : index % 3 === 1 ? "◉" : "⟲"}</span><span className="art-tag">{labCategories.find((item) => item.value === lab.category)?.label}</span></div><div className="lab-card-content"><div className="lab-meta"><span>{difficulties.find((item) => item.value === lab.difficulty)?.label}</span><span className={`availability-chip availability-${lab.status}`}>{availabilityLabels[lab.status]}</span><span>{lab.durationMinutes} min</span></div><h3>{lab.title}</h3><p className="directory-description">{lab.scenario}</p><div className="lab-card-foot"><span>{lab.solves} résolutions</span><strong>{lab.points} pts</strong></div><Link className="lab-open-link" href={`/labs/${lab.id}`}>{lab.status === "coming_soon" ? "Voir le défi à venir" : "Voir le défi"}<span aria-hidden="true">↗</span></Link></div></article>)}</div>}<p className="directory-footnote">Les filtres utilisent des données de démonstration. Les autres labs attendent leur spécification.</p></section></main>;
}

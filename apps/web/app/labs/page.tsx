import Link from "next/link";
import { EmptyState } from "@/components/data-state";
import { LabTiles } from "@/components/lab-tiles";
import { PageFooterActions } from "@/components/page-footer-actions";
import { getLabs } from "@/lib/api/home";
import { availabilityLabels, difficulties, labCategories } from "@/lib/i18n/fr";
import type { LabAvailability, LabCategory, Difficulty } from "@securlab/types";

type Search = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";
const statuses: { value: LabAvailability | ""; label: string }[] = [
  { value: "", label: "Tous les statuts" },
  ...Object.entries(availabilityLabels).map(([value, label]) => ({ value: value as LabAvailability, label })),
];

export const metadata = { title: "Labs" };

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

  return (
    <main id="main-content" className="content-page">
      <div className="shell">
        <h1>Apprends à repérer les <span>failles web.</span></h1>
        <p className="content-lede">Choisis un laboratoire, observe son comportement et découvre les protections adaptées.</p>
        <form className="catalog-filters" action="/labs" method="get">
          <label>Mot-clé<input name="q" type="search" defaultValue={query} placeholder="Ex. session, formulaire" /></label>
          <label>Catégorie<select name="category" defaultValue={category}><option value="">Toutes les catégories</option>{labCategories.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
          <label>Difficulté<select name="difficulty" defaultValue={difficulty}><option value="">Tous les niveaux</option>{difficulties.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
          <label>Disponibilité<select name="status" defaultValue={status}>{statuses.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
          <button className="button button-cyan" type="submit">Filtrer les labs</button>
          <Link className="filter-reset" href="/labs">Effacer les filtres</Link>
        </form>
        {items.length === 0 ? (
          <EmptyState title="Aucun lab trouvé" detail="Essaie un autre terme ou retire un filtre." />
        ) : (
          <LabTiles labs={items} />
        )}
        <PageFooterActions />
      </div>
    </main>
  );
}

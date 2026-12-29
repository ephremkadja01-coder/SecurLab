import Link from "next/link";
import type { LabDetail } from "@securlab/types";
import { availabilityLabels, difficulties, labCategories } from "@/lib/i18n/fr";

const symbols = ["/", "<>", "{}", "[]", "$_", "//", "::"];

export function LabCard({ lab, index }: { lab: LabDetail; index: number }) {
  const category = labCategories.find((item) => item.value === lab.category)?.label ?? lab.category;
  const difficulty = difficulties.find((item) => item.value === lab.difficulty)?.label ?? lab.difficulty;

  return (
    <article className={`lab-card lab-card-${index % 3 + 1}`}>
      <div className={`lab-art lab-art-${index % 3 + 1}`} aria-hidden="true">
        <span className="art-index">DOSSIER / {String(index + 1).padStart(2, "0")}</span>
        <span className="art-symbol">{symbols[index % symbols.length]}</span>
        <span className="art-tag">{category}</span>
      </div>
      <div className="lab-card-content">
        <div className="lab-meta">
          <span>{difficulty}</span>
          <span className={`availability-chip availability-${lab.status}`}>{availabilityLabels[lab.status]}</span>
        </div>
        <h3>{lab.title}</h3>
        <p className="directory-description">{lab.scenario}</p>
        <div className="lab-card-foot"><span>{lab.durationMinutes} min · {lab.solves} résolutions</span><strong>{lab.points} pts</strong></div>
        <Link className="lab-open-link" href={`/labs/${lab.id}`}>
          {lab.status === "coming_soon" ? "Examiner le dossier" : "Ouvrir le dossier"}
        </Link>
      </div>
    </article>
  );
}

import Link from "next/link";
import type { LabDetail } from "@securlab/types";
import { availabilityLabels, difficulties, labCategories } from "@/lib/i18n/fr";

function LabArtwork({ category }: { category: LabDetail["category"] }) {
  if (category === "injection_sql") return (
    <svg className="lab-tile-artwork art-query" viewBox="0 0 300 190" aria-hidden="true">
      <rect x="34" y="24" width="232" height="142" rx="13" />
      <path d="M34 55h232M68 24v142M34 92h232M34 129h232" />
      <path className="art-bright" d="M96 43h86M96 80h116M96 117h71M96 154h102" />
      <circle cx="49" cy="40" r="4" /><circle cx="49" cy="77" r="4" /><circle cx="49" cy="114" r="4" /><circle cx="49" cy="151" r="4" />
      <path className="art-cursor" d="m202 91 38 32-19 3-8 18-11-5 8-17z" />
    </svg>
  );
  if (category === "xss") return (
    <svg className="lab-tile-artwork art-browser" viewBox="0 0 300 190" aria-hidden="true">
      <rect x="30" y="27" width="240" height="139" rx="13" />
      <path d="M30 57h240" /><circle cx="48" cy="42" r="4" /><circle cx="62" cy="42" r="4" /><circle cx="76" cy="42" r="4" />
      <rect x="54" y="77" width="112" height="12" rx="6" /><rect x="54" y="99" width="171" height="8" rx="4" />
      <rect className="art-window" x="116" y="111" width="126" height="42" rx="8" />
      <path className="art-bright" d="m135 132 12-11m0 11-12-11m26 0h28m-28 12h45" />
      <path className="art-cursor" d="m214 83 28 23-14 2-6 13-8-4 6-13z" />
    </svg>
  );
  return (
    <svg className="lab-tile-artwork art-session" viewBox="0 0 300 190" aria-hidden="true">
      <rect x="45" y="34" width="210" height="122" rx="13" />
      <circle cx="150" cy="83" r="24" /><path d="M103 139c5-22 20-33 47-33s42 11 47 33" />
      <rect className="art-window" x="184" y="94" width="54" height="43" rx="8" />
      <path className="art-bright" d="M196 94V81a15 15 0 0 1 30 0v13m-15 15v12" />
      <circle className="art-status" cx="73" cy="57" r="5" />
      <path d="M76 156v13m148-13v13M112 169h76" />
    </svg>
  );
}

export function LabTiles({ labs, descriptionFor }: { labs: LabDetail[]; descriptionFor?: (lab: LabDetail) => string }) {
  const maxPoints = Math.max(...labs.map((lab) => lab.points), 1);
  return (
    <div className="lab-tiles">
      {labs.map((lab, index) => {
        const category = labCategories.find((item) => item.value === lab.category)?.label ?? "Lab";
        const difficulty = difficulties.find((item) => item.value === lab.difficulty)?.label ?? lab.difficulty;
        const linkLabel = "Ouvrir";
        const description = descriptionFor?.(lab) ?? lab.scenario;
        return (
          <article className={`lab-tile lab-tile-${index % 3}`} key={lab.id}>
            <div className="lab-tile-copy">
              <p className="lab-tile-category">{category}</p>
              <h3>{lab.title}</h3>
              <p className="lab-tile-description">{description}</p>
              <p className="lab-tile-meta">{difficulty} <span aria-hidden="true">·</span> {availabilityLabels[lab.status]}</p>
            </div>
            <div className="lab-tile-visual">
              <LabArtwork category={lab.category} />
              <div className="lab-tile-chart" aria-label={`Valeur du lab : ${lab.points} points`}>
                <div className="lab-tile-chart-heading"><span>Points attribués</span><strong>{lab.points}</strong></div>
                <svg viewBox={`0 0 ${Math.max(labs.length * 70, 70)} 48`} preserveAspectRatio="none" role="img" aria-label={`Graphique des points des ${labs.length} labs affichés`}>
                  <line className="lab-chart-baseline" x1="8" x2={Math.max(labs.length * 70 - 8, 62)} y1="45" y2="45" />
                  {labs.map((item, barIndex) => {
                    const height = Math.max(5, item.points / maxPoints * 39);
                    return <rect key={item.id} className={item.id === lab.id ? "lab-chart-bar is-current" : "lab-chart-bar"} x={barIndex * 70 + 20} y={44 - height} width="30" height={height} rx="5" />;
                  })}
                </svg>
              </div>
            </div>
            <Link className="button lab-tile-link" href={`/labs/${lab.id}`} aria-label={`${linkLabel} : ${lab.title}`}>
              {linkLabel}
            </Link>
          </article>
        );
      })}
    </div>
  );
}

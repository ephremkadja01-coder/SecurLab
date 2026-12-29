import { EmptyState } from "@/components/data-state";
import { LeaderboardLine, ScoreBars } from "@/components/score-visuals";
import { PageFooterActions } from "@/components/page-footer-actions";
import { countries, getLeaderboard } from "@/lib/api/home";
import type { LeaderboardPeriod } from "@securlab/types";

type Search = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";

export const metadata = { title: "Classement" };

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const requestedCountry = first(search.country);
  const country = countries.includes(requestedCountry) ? requestedCountry : "";
  const requestedPeriod = first(search.period);
  const period: LeaderboardPeriod = requestedPeriod === "week" || requestedPeriod === "month" ? requestedPeriod : "global";
  const entries = await getLeaderboard({ country, period });

  return (
    <main id="main-content" className="content-page leaderboard-page">
      <div className="shell">
        <h1>Les scores suivent <span>la pratique.</span></h1>
        <p className="content-lede">Compare les points et les résolutions enregistrés par les membres.</p>
        <form className="ranking-filters" method="get" action="/classement">
          <label>Période<select name="period" defaultValue={period}><option value="week">Cette semaine</option><option value="month">Ce mois</option><option value="global">Depuis le début</option></select></label>
          <label>Pays<select name="country" defaultValue={country}><option value="">Tous les pays</option>{countries.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <button className="button button-cyan" type="submit">Filtrer le classement</button>
        </form>
        {entries.length === 0 ? <EmptyState title="Aucun score pour ce pays" detail="Choisis un autre pays pour afficher les résultats." /> : (
          <>
            <section className="ranking-visual" aria-labelledby="ranking-visual-title">
              <h2 id="ranking-visual-title">Scores actuels par membre</h2>
              <LeaderboardLine entries={entries} />
              <ScoreBars entries={entries} />
            </section>
            <section className="ranking-table" aria-labelledby="ranking-table-title">
              <h2 id="ranking-table-title">Résolutions enregistrées</h2>
              <div className="leaderboard-columns"><span>Rang</span><span>Membre</span><span>Score</span></div>
              {entries.map((user) => (
                <div className="leader-row" key={user.username}>
                  <span className={`rank rank-${user.rank}`}>{user.rank}</span>
                  <span className="user-avatar">{user.username.slice(0, 1)}</span>
                  <span className="user-info"><strong>{user.username}</strong><small>{user.country} · {user.solvedLabs} labs résolus</small></span>
                  <strong className="user-points">{user.points.toLocaleString("fr-FR")} <small>pts</small></strong>
                </div>
              ))}
            </section>
          </>
        )}
        <p className="directory-footnote">Les scores visibles sont les données d’exemple actuellement fournies par l’application.</p>
        <PageFooterActions />
      </div>
    </main>
  );
}

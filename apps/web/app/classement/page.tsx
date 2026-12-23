import { EmptyState } from "@/components/data-state";
import { countries, getLeaderboard } from "@/lib/api/home";
import type { LeaderboardPeriod } from "@securlab/types";

type Search = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";
const periods: { value: LeaderboardPeriod; label: string }[] = [{ value: "week", label: "Cette semaine" }, { value: "month", label: "Ce mois" }, { value: "global", label: "Global" }];

export const metadata = { title: "Classement — SecurLab" };

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const requestedPeriod = first(search.period);
  const period = periods.some((item) => item.value === requestedPeriod) ? requestedPeriod as LeaderboardPeriod : "week";
  const requestedCountry = first(search.country);
  const country = countries.includes(requestedCountry) ? requestedCountry : "";
  const entries = await getLeaderboard({ period, country });

  return <main className="directory-page leaderboard-page"><section className="directory-hero"><div className="shell"><p className="eyebrow">La communauté SecurLab</p><h1>Chaque progrès<br /><span>compte.</span></h1><p>Découvre celles et ceux qui avancent avec curiosité et méthode.</p></div></section><section className="shell leaderboard-directory"><div className="directory-toolbar"><div><p className="eyebrow">Les scores</p><h2>Classement public</h2></div><span className="mock-label"><i /> Données de démonstration</span></div><form className="ranking-filters" method="get" action="/classement"><label>Période<select name="period" defaultValue={period}>{periods.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label>Pays<select name="country" defaultValue={country}><option value="">Tous les pays</option>{countries.map((item) => <option key={item} value={item}>{item}</option>)}</select></label><button className="button button-primary" type="submit">Afficher</button></form>{entries.length === 0 ? <EmptyState title="Pas encore de score pour ce filtre" detail="Choisis une autre période ou affiche tous les pays." /> : <div className="leaderboard-card leaderboard-card-large"><div className="leaderboard-title"><div><span className="eyebrow">{periods.find((item) => item.value === period)?.label}{country ? ` · ${country}` : ""}</span><h2>Les éclaireurs</h2></div><span className="live-pill"><i /> Démonstration</span></div><div className="leaderboard-columns"><span>Rang</span><span>Joueur</span><span>Labs · points</span></div>{entries.map((user) => <div className="leader-row" key={user.username}><span className={`rank rank-${user.rank}`}>{String(user.rank).padStart(2, "0")}</span><span className="user-avatar">{user.username.slice(0, 1)}</span><span className="user-info"><strong>{user.username}</strong><small>{user.country} · {user.solvedLabs} labs résolus</small></span><strong className="user-points">{user.points.toLocaleString("fr-FR")} <small>pts</small></strong></div>)}</div>}<p className="directory-footnote">Ces profils et scores sont fictifs. Le classement réel sera relié au backend.</p></section></main>;
}

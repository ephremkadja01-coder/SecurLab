import Link from "next/link";
import { EmptyState } from "@/components/data-state";
import { ProgressChart } from "@/components/score-visuals";
import { HomeReturnLink } from "@/components/home-return-link";
import { getProfile } from "@/lib/api/home";

export const metadata = { title: "Mon profil" };

export default async function ProfilePage() {
  const profile = await getProfile();
  const historyPoints = profile.history.reduce((sum, item) => sum + item.points, 0);

  return (
    <main id="main-content" className="dashboard-page profile-page">
      <div className="shell">
        <HomeReturnLink />
        <Link className="detail-back" href="/dashboard">Retour au tableau de bord</Link>
        <section className="profile-card">
          <div className="profile-avatar" aria-hidden="true">{profile.username.slice(0, 1)}</div>
          <div className="profile-main"><p className="eyebrow">Profil public / démonstration</p><h1>{profile.username}</h1><p>{profile.bio}</p><div className="profile-links"><span>{profile.country}</span>{profile.githubUrl && <a href={profile.githubUrl} target="_blank" rel="noreferrer">GitHub </a>}{profile.linkedInUrl && <a href={profile.linkedInUrl} target="_blank" rel="noreferrer">LinkedIn </a>}</div></div>
          <div className="profile-level"><span>Niveau</span><strong>{String(profile.level).padStart(2, "0")}</strong><small>{profile.points.toLocaleString("fr-FR")} points</small></div>
        </section>
        <section className="profile-analytics">
          <div className="chart-card">
            <div className="chart-card-header"><div><p className="eyebrow">Historique disponible</p><h2>Points par résolution</h2><p>Progression cumulée des labs enregistrés.</p></div><span className="chart-total">{historyPoints.toLocaleString("fr-FR")} <small>pts</small></span></div>
            <ProgressChart history={profile.history} />
          </div>
          <div className="dashboard-panel profile-badges"><p className="eyebrow">Repères acquis</p><h2>Badges</h2><div className="badge-row">{profile.badges.map((badge, index) => <span key={badge}><b>{String(index + 1).padStart(2, "0")}</b> {badge}</span>)}</div><p className="badge-note">Chaque badge marque une étape de pratique enregistrée.</p></div>
        </section>
        <section className="dashboard-panel profile-history">
          <div className="dashboard-section-heading"><div><p className="eyebrow">Journal de pratique</p><h2>Labs résolus</h2></div><span className="mono muted">{String(profile.history.length).padStart(2, "0")} entrées</span></div>
          {profile.history.length === 0 ? <EmptyState title="Aucun lab terminé" detail="Les résolutions apparaîtront ici après validation." /> : <div className="history-list">{[...profile.history].sort((a, b) => b.solvedAt.localeCompare(a.solvedAt)).map((item, index) => <article className="history-row" key={item.labId}><span className="history-index">{String(index + 1).padStart(2, "0")}</span><div><strong>{item.labTitle}</strong><small>{new Date(`${item.solvedAt}T12:00:00`).toLocaleDateString("fr-FR")} · {item.durationMinutes} min · {item.hintsUsed} indice(s)</small></div><b>{item.points} pts</b></article>)}</div>}
        </section>
        <p className="directory-footnote">Les informations de ce profil sont des exemples. La modification du profil sera reliée au backend.</p>
      </div>
    </main>
  );
}

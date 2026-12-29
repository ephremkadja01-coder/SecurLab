import Link from "next/link";
import { EmptyState } from "@/components/data-state";
import { LabTiles } from "@/components/lab-tiles";
import { ProgressChart } from "@/components/score-visuals";
import { PageFooterActions } from "@/components/page-footer-actions";
import { getDashboardOverview, getLabs } from "@/lib/api/home";

export const metadata = { title: "Mon espace" };

export default async function DashboardPage() {
  const [data, labs] = await Promise.all([getDashboardOverview(), getLabs()]);
  const profile = data.profile;
  const recommendedLabs = labs.filter((lab) => data.recommendedLabs.some((recommended) => recommended.id === lab.id));

  return (
    <main id="main-content" className="dashboard-page">
      <div className="shell">
        <div className="dashboard-heading">
          <div><p className="eyebrow">Poste de contrôle / compte personnel</p><h1>Bonjour, {profile.username}.</h1><p>Voici les traces laissées par ton parcours de pratique.</p></div>
          <Link className="button button-primary" href="/labs">Choisir un lab </Link>
        </div>
        <div className="dashboard-stats">
          <article><span>Points cumulés</span><strong>{profile.points.toLocaleString("fr-FR")}</strong><small>Niveau {profile.level}</small></article>
          <article><span>Labs terminés</span><strong>{profile.history.length}</strong><small>Résolutions enregistrées</small></article>
          <article><span>Parcours hebdomadaire</span><strong>{data.weeklyProgress}%</strong><div className="progress-track" aria-label={`${data.weeklyProgress}% de progression hebdomadaire`}><i style={{ width: `${data.weeklyProgress}%` }} /></div></article>
        </div>
        <div className="dashboard-main-grid">
          <section className="chart-card" aria-labelledby="dashboard-chart-title">
            <div className="chart-card-header"><div><p className="eyebrow">Activité enregistrée</p><h2 id="dashboard-chart-title">Points issus des résolutions</h2><p>Somme des points dans l’historique disponible.</p></div><span className="chart-total">{profile.history.reduce((sum, item) => sum + item.points, 0).toLocaleString("fr-FR")} <small>pts</small></span></div>
            <ProgressChart history={profile.history} />
          </section>
        </div>
        <section className="dashboard-section dashboard-lab-directory" aria-labelledby="active-labs-title">
          <div className="dashboard-section-heading"><div><p className="eyebrow">À reprendre</p><h2 id="active-labs-title">Rubriques de lab</h2></div></div>
          {labs.length === 0 ? <EmptyState title="Aucun lab au catalogue" detail="Les rubriques apparaîtront ici dès qu’un lab sera ajouté." /> : <LabTiles labs={labs} />}
        </section>
        <section className="dashboard-section dashboard-lab-directory" aria-labelledby="recommended-labs-title">
          <div className="dashboard-section-heading"><div><p className="eyebrow">Pour continuer</p><h2 id="recommended-labs-title">Labs recommandés</h2></div></div>
          {recommendedLabs.length === 0 ? <EmptyState title="Aucune recommandation pour le moment" detail="De nouveaux labs seront proposés ici au fil de ta progression." /> : <LabTiles labs={recommendedLabs} />}
        </section>
        <section className="dashboard-bottom">
          <div className="dashboard-panel"><p className="eyebrow">Identité publique</p><h2>Ton profil de pratique</h2><p>Consulte les informations visibles par les autres membres.</p><Link className="text-link" href="/profil">Ouvrir mon profil </Link></div>
          <div className="dashboard-panel"><p className="eyebrow">Repères acquis</p><h2>{profile.badges.length} badges obtenus</h2><div className="badge-row">{profile.badges.map((badge, index) => <span key={badge}><b>{String(index + 1).padStart(2, "0")}</b> {badge}</span>)}</div></div>
        </section>
        <p className="directory-footnote">Les valeurs visibles sont des données de démonstration et ne reflètent pas encore un compte connecté.</p>
        <PageFooterActions />
      </div>
    </main>
  );
}

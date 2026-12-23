import Link from "next/link";
import { EmptyState } from "@/components/data-state";
import { getProfile } from "@/lib/api/home";

export const metadata = { title: "Mon profil — SecurLab" };

export default async function ProfilePage() {
  const profile = await getProfile();
  return <main className="dashboard-page"><div className="shell"><Link className="detail-back" href="/dashboard">← Retour au tableau de bord</Link><section className="profile-card"><div className="profile-avatar">{profile.username.slice(0, 1)}</div><div className="profile-main"><p className="eyebrow">Profil public · démonstration</p><h1>{profile.username}</h1><p>{profile.bio}</p><div className="profile-links"><span>{profile.country}</span><a href={profile.githubUrl} target="_blank" rel="noreferrer">GitHub ↗</a><a href={profile.linkedInUrl} target="_blank" rel="noreferrer">LinkedIn ↗</a></div></div><div className="profile-level"><span>Niveau</span><strong>{profile.level}</strong><small>{profile.points} points</small></div></section><section className="profile-sections"><div className="dashboard-panel"><p className="eyebrow">Progression</p><h2>Badges</h2><div className="badge-row">{profile.badges.map((badge) => <span key={badge}>✦ {badge}</span>)}</div></div><div className="dashboard-panel"><p className="eyebrow">Activité</p><h2>Historique des labs</h2>{profile.history.length === 0 ? <EmptyState title="Aucun lab terminé" detail="Les labs terminés apparaîtront ici." /> : <div className="history-list">{profile.history.map((item) => <article className="history-row" key={item.labId}><div><strong>{item.labTitle}</strong><small>{new Date(`${item.solvedAt}T12:00:00`).toLocaleDateString("fr-FR")} · {item.durationMinutes} min · {item.hintsUsed} indice(s)</small></div><b>{item.points} pts</b></article>)}</div>}</div></section><p className="directory-footnote">Les informations de ce profil sont des exemples. La modification du profil sera reliée au backend.</p></div></main>;
}

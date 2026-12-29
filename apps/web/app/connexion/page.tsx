import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Connexion — SecurLab" };

export default function LoginPage() {
  return <main id="main-content" className="auth-page"><div className="auth-backdrop" aria-hidden="true" /><div className="auth-shell"><div className="auth-story"><Link href="/" className="auth-back">Retour à l’accueil</Link><p className="eyebrow">Reprise de session</p><h1>Reprends<br /><span>ton enquête.</span></h1><p>Retrouve tes laboratoires, tes résolutions et le prochain dossier de ton parcours.</p><div className="auth-story-stats"><span><b>01</b> Historique de pratique</span><span><b>02</b> Points et badges</span></div></div><AuthForm mode="login" /></div></main>;
}

import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Mot de passe oublié — SecurLab" };

export default function PasswordResetPage() {
  return <main id="main-content" className="auth-page"><div className="auth-backdrop" aria-hidden="true" /><div className="auth-shell"><div className="auth-story"><Link href="/connexion" className="auth-back">Retour à la connexion</Link><p className="eyebrow">Récupération sécurisée</p><h1>Rétablis<br /><span>ton accès.</span></h1><p>Demande un lien de récupération à l’adresse associée à ton espace.</p></div><AuthForm mode="reset" /></div></main>;
}

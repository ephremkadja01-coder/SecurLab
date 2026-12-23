import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Mot de passe oublié — SecurLab" };

export default function PasswordResetPage() {
  return <main className="auth-page"><div className="auth-backdrop" aria-hidden="true" /><div className="auth-shell"><div className="auth-story"><Link href="/connexion" className="auth-back">← Retour à la connexion</Link><p className="eyebrow">Récupération du compte</p><h1>On repart<br /><span>ensemble.</span></h1><p>Demande un lien de récupération avec l’adresse e-mail de ton compte.</p></div><AuthForm mode="reset" /></div></main>;
}

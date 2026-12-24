import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Vérification d’adresse — SecurLab" };

export default function EmailVerificationPage() {
  return <main className="auth-page"><div className="auth-backdrop" aria-hidden="true" /><div className="auth-shell"><div className="auth-story"><Link href="/inscription" className="auth-back">← Retour à l’inscription</Link><p className="eyebrow">Une dernière étape</p><h1>Vérifie ton<br /><span>adresse e-mail.</span></h1><p>Entre le code à six chiffres envoyé à l’adresse de ton compte.</p></div><AuthForm mode="verify" /></div></main>;
}

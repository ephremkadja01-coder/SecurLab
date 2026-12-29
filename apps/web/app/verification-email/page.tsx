import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Vérification d’adresse — SecurLab" };

export default function EmailVerificationPage() {
  return <main id="main-content" className="auth-page"><div className="auth-backdrop" aria-hidden="true" /><div className="auth-shell"><div className="auth-story"><Link href="/inscription" className="auth-back">Retour à l’inscription</Link><p className="eyebrow">Contrôle d’identité</p><h1>Confirme<br /><span>ton adresse.</span></h1><p>Entre le code à six chiffres envoyé à l’adresse de ton compte.</p></div><AuthForm mode="verify" /></div></main>;
}

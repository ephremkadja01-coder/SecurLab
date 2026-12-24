import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Créer un compte — SecurLab" };

export default function SignupPage() {
  return <main className="auth-page"><div className="auth-backdrop" aria-hidden="true" /><div className="auth-shell"><div className="auth-story"><Link href="/" className="auth-back">← Retour à l’accueil</Link><p className="eyebrow">Ton aventure commence ici</p><h1>Apprends en<br /><span>faisant.</span></h1><p>Des environnements isolés, des défis progressifs et des indices pour te guider sans te donner la réponse.</p><div className="auth-story-stats"><span><b>01</b> Commence à ton rythme</span><span><b>02</b> Pratique en toute sécurité</span></div></div><AuthForm mode="signup" /></div></main>;
}

import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Créer un compte — SecurLab" };

export default function SignupPage() {
  return <main id="main-content" className="auth-page"><div className="auth-backdrop" aria-hidden="true" /><div className="auth-shell"><div className="auth-story"><Link href="/" className="auth-back">Retour à l’accueil</Link><p className="eyebrow">Ouverture du premier dossier</p><h1>Apprends en<br /><span>enquêtant.</span></h1><p>Crée ton espace de pratique, garde la trace de tes résolutions et progresse à travers des labs isolés.</p><div className="auth-story-stats"><span><b>01</b> Un parcours à ton rythme</span><span><b>02</b> Des indices sans solution donnée</span></div></div><AuthForm mode="signup" /></div></main>;
}

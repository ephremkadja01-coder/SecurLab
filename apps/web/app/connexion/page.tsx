import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Connexion — SecurLab" };

export default function LoginPage() {
  return <main className="auth-page"><div className="auth-backdrop" aria-hidden="true" /><div className="auth-shell"><div className="auth-story"><Link href="/" className="auth-back">← Retour à l’accueil</Link><p className="eyebrow">Retrouve ton espace</p><h1>Prêt à<br /><span>reprendre ?</span></h1><p>Reviens à tes labs, retrouve ta progression et continue ton prochain défi.</p><div className="auth-story-stats"><span><b>01</b> Tes labs en cours</span><span><b>02</b> Tes points et badges</span></div></div><AuthForm mode="login" /></div></main>;
}

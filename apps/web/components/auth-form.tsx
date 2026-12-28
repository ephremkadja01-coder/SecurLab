"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { fr } from "@/lib/i18n/fr";
import { loginUser, registerUser, requestPasswordReset, verifyEmail } from "@/lib/api/auth";

type AuthMode = "signup" | "login" | "reset" | "verify";

export function AuthForm({ mode }: { mode: AuthMode }) {
  const isSignup = mode === "signup";
  const isReset = mode === "reset";
  const isVerify = mode === "verify";
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (isSignup && values.get("password") !== values.get("confirm-password")) {
      setMessage(fr.auth.passwordMismatch);
      return;
    }
    const email = String(values.get("email") ?? "");
    if (isReset) {
      setMessage((await requestPasswordReset(email)).message);
      return;
    }
    if (isVerify) {
      setMessage((await verifyEmail(email, String(values.get("verification-code") ?? ""))).message);
      return;
    }
    if (isSignup) {
      setMessage((await registerUser({ username: String(values.get("username") ?? ""), email, password: String(values.get("password") ?? "") })).message);
      return;
    }
    setMessage((await loginUser({ email, password: String(values.get("password") ?? "") })).message);
  }

  return (
    <section className="auth-card">
      <div className="auth-card-heading">
        <span className="auth-card-icon" aria-hidden="true">{isSignup ? "✦" : isReset ? "↺" : "↗"}</span>
        <p className="eyebrow">{isSignup ? "Nouveau compte" : isReset ? "Accès au compte" : isVerify ? "Vérification d’adresse" : "Bon retour"}</p>
        <h2>{isSignup ? "Rejoins le terrain." : isReset ? "On va t’aider." : isVerify ? "Confirme ton adresse." : "Content de te revoir."}</h2>
        <p>{isSignup ? "Crée ton espace pour garder une trace de tes progrès." : isReset ? "Indique l’adresse liée à ton compte." : isVerify ? "Saisis le code reçu par e-mail." : "Connecte-toi pour retrouver tes labs et tes points."}</p>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        {isSignup && <div className="field-group"><label htmlFor="username">Pseudo</label><input id="username" name="username" autoComplete="username" minLength={3} maxLength={24} placeholder="Ex. NayaSec" required /></div>}
        <div className="field-group"><label htmlFor="email">{fr.auth.email}</label><input id="email" name="email" type="email" autoComplete="email" placeholder="toi@exemple.com" required /></div>
        {isVerify && <div className="field-group"><label htmlFor="verification-code">Code de vérification</label><input id="verification-code" name="verification-code" inputMode="numeric" pattern="[0-9]{6}" minLength={6} maxLength={6} placeholder="6 chiffres" required /></div>}
        {!isReset && !isVerify && <div className="field-group"><label htmlFor="password">{fr.auth.password}</label><input id="password" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={isSignup ? 8 : undefined} placeholder={isSignup ? "8 caractères minimum" : "Ton mot de passe"} required /></div>}
        {isSignup && <div className="field-group"><label htmlFor="confirm-password">{fr.auth.confirmPassword}</label><input id="confirm-password" name="confirm-password" type="password" autoComplete="new-password" minLength={8} placeholder="Retape ton mot de passe" required /></div>}
        {mode === "login" && <div className="auth-options"><label className="check-label"><input type="checkbox" name="remember" /> Se souvenir de moi</label><Link href="/mot-de-passe-oublie">Mot de passe oublié ?</Link></div>}
        {isSignup && <label className="check-label terms-check"><input type="checkbox" name="terms" required /> J’accepte les conditions d’utilisation et la politique de confidentialité.</label>}
        <button className="button button-primary auth-submit" type="submit">{isSignup ? "Créer mon compte" : isReset ? "Demander un lien" : isVerify ? "Vérifier mon adresse" : "Se connecter"}<span aria-hidden="true">↗</span></button>
        {message && <p className="auth-feedback" role="status">{message}</p>}
      </form>

      {!isReset && !isVerify && <div className="provider-area"><div className="auth-divider"><span />ou continuer avec<span /></div><div className="provider-row"><button type="button" disabled>GitHub</button><button type="button" disabled>Google</button></div><p>Les connexions sociales seront activées avec le backend.</p></div>}

      <p className="auth-switch">{isSignup ? "Tu as déjà un compte ?" : isReset || isVerify ? "Tu as retrouvé ton accès ?" : "Tu nous rejoins pour la première fois ?"} <Link href={isSignup || isReset || isVerify ? "/connexion" : "/inscription"}>{isSignup || isReset || isVerify ? "Se connecter" : "Créer un compte"}</Link></p>
      <p className="auth-note"><span aria-hidden="true">◈</span> Tes données restent privées et protégées.</p>
    </section>
  );
}

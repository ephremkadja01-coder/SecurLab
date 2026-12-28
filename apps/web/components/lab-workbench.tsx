"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { HintResponse, LabAvailability, LabSession } from "@securlab/types";
import { requestLabHint, resetLabSession, startLabSession, stopLabSession, submitLabFlag } from "@/lib/api/home";

export function LabWorkbench({ slug, availability }: { slug: string; availability: LabAvailability }) {
  const [session, setSession] = useState<LabSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [flagMessage, setFlagMessage] = useState("");
  const [hints, setHints] = useState<HintResponse[]>([]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (session?.status !== "ready" || !session.expiresAt) return;
    const expiresAt = session.expiresAt;
    const sessionId = session.id;
    const timer = window.setInterval(() => {
      const timestamp = Date.now();
      setNow(timestamp);
      if (new Date(expiresAt).getTime() <= timestamp) setSession((current) => current?.id === sessionId ? { ...current, status: "expired", message: "La session de démonstration a expiré." } : current);
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [session?.id, session?.status, session?.expiresAt]);

  async function start() {
    setBusy(true);
    setSession({ id: `demo-${slug}`, status: "starting", demo: true });
    setSession(await startLabSession(slug));
    setBusy(false);
  }

  async function stop() {
    setBusy(true);
    setSession(await stopLabSession(slug));
    setBusy(false);
  }

  async function reset() {
    setBusy(true);
    setSession(await resetLabSession(slug));
    setBusy(false);
  }

  async function askHint(level: 1 | 2 | 3) {
    const hint = await requestLabHint(level);
    setHints((current) => [...current, hint]);
  }

  async function submitFlag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedFlag = String(new FormData(event.currentTarget).get("flag") ?? "");
    const result = await submitLabFlag(submittedFlag);
    setFlagMessage(result.message);
  }

  const status = session?.status ?? "stopped";
  const canStart = availability === "available" && status !== "ready" && !busy;
  const remainingMinutes = session?.status === "ready" && session.expiresAt ? Math.max(0, Math.ceil((new Date(session.expiresAt).getTime() - now) / 60_000)) : null;

  return <div className="lab-workbench">
    <div className="workbench-top"><div><p className="eyebrow">Espace de pratique</p><h2>Ton lab</h2></div><span className={`session-status session-${status}`}><i />{status === "ready" ? "Prêt · démo" : status === "starting" ? "En démarrage" : status === "error" ? "Indisponible" : status === "expired" ? "Session expirée" : "Arrêté"}</span></div>
    <div className="workbench-demo-note">Mode démonstration : les commandes illustrent le parcours. Le service réel de lancement n’est pas connecté.</div>
    {session?.url && status === "ready" && <div className="session-url"><span>URL du lab (exemple local)</span><a href={session.url} target="_blank" rel="noreferrer">{session.url} ↗</a><small>Expire dans {remainingMinutes ?? 60} min</small></div>}
    {session?.message && <p className="workbench-message" role="status">{session.message}</p>}
    <div className="workbench-actions"><button className="button button-primary" type="button" onClick={start} disabled={!canStart}>{busy && status === "starting" ? "Démarrage…" : "Démarrer le lab"}</button><button className="button button-outline" type="button" onClick={stop} disabled={busy || status !== "ready"}>Arrêter</button><button className="button button-outline" type="button" onClick={reset} disabled={busy || (status !== "ready" && status !== "expired")}>Réinitialiser</button></div><p className="quota-note">Quota prévu : 1 lab gratuit · 3 labs Premium. Le contrôle sera appliqué par le backend.</p>
    {availability !== "available" && <p className="workbench-message">Ce lab est encore en préparation et n’est pas lançable.</p>}
    <form className="flag-form" onSubmit={submitFlag}><label htmlFor="flag">Soumettre un flag</label><div><input id="flag" name="flag" autoComplete="off" spellCheck={false} placeholder="Colle le flag obtenu" required /><button className="button button-primary" type="submit">Vérifier</button></div>{flagMessage && <p role="status">{flagMessage}</p>}<small>La vérification et l’attribution des points se feront côté serveur.</small></form>
    <section className="hint-panel" aria-live="polite"><div className="hint-heading"><div><p className="eyebrow">Besoin d’un coup de pouce ?</p><h3>Indices progressifs</h3></div><span>Chaque indice coûte des points</span></div><div className="hint-levels">{([1, 2, 3] as const).map((level) => <button type="button" className="hint-button" key={level} onClick={() => askHint(level)} disabled={hints.some((hint) => hint.level === level)}>Indice {level}<small>−{level * 10} pts</small></button>)}</div>{hints.map((hint) => <div className="hint-answer" key={hint.level}><strong>Indice {hint.level}</strong><p>{hint.text}</p><small>Démonstration · pénalité prévue : {hint.pointsPenalty} points</small></div>)}</section>
  </div>;
}

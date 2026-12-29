"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { HintResponse, LabAvailability, LabSession } from "@securlab/types";
import { requestLabHint, resetLabSession, startLabSession, stopLabSession, submitLabFlag } from "@/lib/api/home";
import { fr } from "@/lib/i18n/fr";

export function LabWorkbench({ slug, availability }: { slug: string; availability: LabAvailability }) {
  const copy = fr.workbench;
  const [session, setSession] = useState<LabSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [flagBusy, setFlagBusy] = useState(false);
  const [flagMessage, setFlagMessage] = useState("");
  const [hints, setHints] = useState<HintResponse[]>([]);
  const [hintBusy, setHintBusy] = useState(false);
  const [hintError, setHintError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (session?.status !== "ready" || !session.expiresAt) return;
    const expiresAt = session.expiresAt;
    const sessionId = session.id;
    const timer = window.setInterval(() => {
      const timestamp = Date.now();
      setNow(timestamp);
      if (new Date(expiresAt).getTime() <= timestamp) setSession((current) => current?.id === sessionId ? { ...current, status: "expired", message: copy.expiredMessage } : current);
    }, 15_000);
    return () => window.clearInterval(timer);
  }, [copy.expiredMessage, session?.id, session?.status, session?.expiresAt]);

  async function start() {
    setBusy(true);
    setSession({ id: `demo-${slug}`, status: "starting", demo: true });
    try {
      setSession(await startLabSession(slug));
    } catch {
      setSession({ id: `demo-${slug}`, status: "error", demo: true, message: copy.startFailed });
    } finally {
      setBusy(false);
    }
  }

  async function stop() {
    setBusy(true);
    try {
      setSession(await stopLabSession(slug));
    } catch {
      setSession((current) => current ? { ...current, message: copy.stopFailed } : current);
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setBusy(true);
    try {
      setSession(await resetLabSession(slug));
    } catch {
      setSession((current) => current ? { ...current, message: copy.resetFailed } : current);
    } finally {
      setBusy(false);
    }
  }

  async function askHint(level: 1 | 2 | 3) {
    setHintBusy(true);
    setHintError("");
    try {
      const hint = await requestLabHint(level);
      setHints((current) => [...current, hint]);
    } catch {
      setHintError(copy.hintFailed);
    } finally {
      setHintBusy(false);
    }
  }

  async function submitFlag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submittedFlag = String(new FormData(event.currentTarget).get("flag") ?? "");
    setFlagBusy(true);
    try {
      const result = await submitLabFlag(submittedFlag);
      setFlagMessage(result.message);
    } catch {
      setFlagMessage(copy.flagFailed);
    } finally {
      setFlagBusy(false);
    }
  }

  const status = session?.status ?? "stopped";
  const canStart = availability === "available" && status !== "ready" && !busy;
  const remainingMinutes = session?.status === "ready" && session.expiresAt ? Math.max(0, Math.ceil((new Date(session.expiresAt).getTime() - now) / 60_000)) : null;

  return <div className="lab-workbench">
    <div className="workbench-top"><div><p className="eyebrow">{copy.area}</p><h2>{copy.title}</h2></div><span className={`session-status session-${status}`}><i />{copy.status[status]}</span></div>
    <div className="workbench-demo-note">{copy.demoNote}</div>
    {session?.url && status === "ready" && <div className="session-url"><span>{copy.localUrl}</span><a href={session.url} target="_blank" rel="noreferrer">{session.url} </a><small>{copy.expiresIn} {remainingMinutes ?? 60} min</small></div>}
    {session?.message && <p className="workbench-message" role="status">{session.message}</p>}
    <div className="workbench-actions"><button className="button button-primary" type="button" onClick={start} disabled={!canStart}>{busy && status === "starting" ? copy.starting : copy.start}</button><button className="button button-outline" type="button" onClick={stop} disabled={busy || status !== "ready"}>{copy.stop}</button><button className="button button-outline" type="button" onClick={reset} disabled={busy || (status !== "ready" && status !== "expired")}>{copy.reset}</button></div><p className="quota-note">{copy.quota}</p>
    {availability !== "available" && <p className="workbench-message">{copy.unavailable}</p>}
    <form className="flag-form" onSubmit={submitFlag}><label htmlFor="flag">{copy.flagLabel}</label><div><input id="flag" name="flag" autoComplete="off" spellCheck={false} placeholder={copy.flagPlaceholder} required disabled={status !== "ready" || flagBusy} /><button className="button button-primary" type="submit" disabled={status !== "ready" || flagBusy}>{flagBusy ? copy.verifying : copy.verify}</button></div>{flagMessage && <p role="status">{flagMessage}</p>}<small>{copy.flagServerNote}</small></form>
    <section className="hint-panel" aria-live="polite"><div className="hint-heading"><div><p className="eyebrow">{copy.needHelp}</p><h3>{copy.assistantTitle}</h3></div><span>{copy.hintCost}</span></div><div className="hint-chat-intro"><span aria-hidden="true">IA</span><p>{copy.assistantIntro}</p></div><div className="hint-levels">{([1, 2, 3] as const).map((level) => <button type="button" className="hint-button" key={level} onClick={() => askHint(level)} disabled={hintBusy || hints.some((hint) => hint.level === level)}>{hintBusy ? copy.hintSearch : `${copy.hint} ${level}`}<small>−{level * 10} {copy.points}</small></button>)}</div>{hintError && <p className="hint-error" role="status">{hintError}</p>}{hints.map((hint) => <div className="hint-answer" key={hint.level}><strong>{copy.hint} {hint.level}</strong><p>{hint.text}</p><small>{copy.hintPenalty} {hint.pointsPenalty} {copy.points}</small></div>)}</section>
  </div>;
}

"use client";

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="data-state"><span aria-hidden="true">⌕</span><h2>{title}</h2><p>{detail}</p></div>;
}

export function LoadingState({ label }: { label: string }) {
  return <div className="data-loading" role="status"><span className="loading-orb" /><span>Chargement de {label}…</span></div>;
}

export function ErrorState({ title = "Impossible de charger ces données", detail = "Vérifie ta connexion puis réessaie.", onRetry }: { title?: string; detail?: string; onRetry?: () => void }) {
  return <div className="data-state data-error"><span aria-hidden="true">!</span><h2>{title}</h2><p>{detail}</p>{onRetry && <button className="button button-outline" onClick={onRetry}>Réessayer</button>}</div>;
}

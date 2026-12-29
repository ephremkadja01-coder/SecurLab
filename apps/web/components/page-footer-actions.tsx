import Link from "next/link";

type PageFooterActionsProps = {
  showCatalog?: boolean;
  showDashboard?: boolean;
};

export function PageFooterActions({ showCatalog = false, showDashboard = false }: PageFooterActionsProps) {
  return (
    <nav className="page-footer-actions" aria-label="Liens de retour">
      {showDashboard && <Link className="button button-footer-return" href="/dashboard">Retour au tableau de bord</Link>}
      {showCatalog && <Link className="button button-footer-return" href="/labs">Retour au catalogue</Link>}
      <Link className="button button-footer-return" href="/">Retour au menu principal</Link>
    </nav>
  );
}

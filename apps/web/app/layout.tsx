import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { ButtonMotion } from "@/components/button-motion";

export const metadata: Metadata = {
  title: { default: "Securlab — Apprendre la cybersécurité par la pratique", template: "%s · Securlab" },
  description: "Des laboratoires guidés pour comprendre les failles web et apprendre à mieux protéger les applications.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <a className="skip-link" href="#main-content">Aller au contenu</a>
        <SiteHeader />
        <ButtonMotion />
        {children}
        <footer className="site-footer">
          <div className="shell footer-inner">
            <Link className="brand footer-brand" href="/" aria-label="SecurLab, accueil">
              <span className="brand-mark" aria-hidden="true"><span>S</span></span> SecurLab
            </Link>
            <p>Apprendre à défendre en pratiquant la cybersécurité.</p>
            <nav className="footer-links" aria-label="Liens de pied de page">
              <Link href="/labs">Labs</Link>
              <Link href="/parcours">Parcours</Link>
              <Link href="/classement">Classement</Link>
              <Link href="/guides">Guide</Link>
              <Link href="/a-propos">À propos</Link>
            </nav>
            <span>© Securlab</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

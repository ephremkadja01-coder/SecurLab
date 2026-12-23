import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import "./overrides.css";
import "./lab-detail.css";
import "./data-pages.css";
import "./home-preview.css";
import "./accessibility.css";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "SecurLab — Apprends la cybersécurité en pratiquant",
  description:
    "Des laboratoires de cybersécurité isolés, progressifs et guidés en français.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <SiteHeader />
        {children}
        <footer className="site-footer">
          <div className="shell footer-inner">
            <Link className="brand footer-brand" href="/" aria-label="SecurLab, accueil">
              <span className="brand-mark" aria-hidden="true">S</span> SecurLab
            </Link>
            <p>Apprendre, pratiquer, progresser — en toute sécurité.</p>
            <span>© 2026 SecurLab</span>
          </div>
        </footer>
      </body>
    </html>
  );
}

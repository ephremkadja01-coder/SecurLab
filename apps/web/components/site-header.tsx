"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/labs", label: "Labs" },
  { href: "/parcours", label: "Parcours" },
  { href: "/classement", label: "Classement" },
  { href: "/guides", label: "Guide" },
  { href: "/a-propos", label: "À propos" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="brand" href="/" aria-label="Securlab, accueil">Securlab</Link>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">{open ? "Fermer le menu" : "Ouvrir le menu"}</span>
          <span className="menu-glyph" aria-hidden="true">{open ? "×" : "≡"}</span>
        </button>
        <nav id="main-navigation" className={`main-nav${open ? " is-open" : ""}`} aria-label="Navigation principale">
          {links.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link key={link.href} className="nav-link" href={link.href} aria-label={link.label} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
                <span className="nav-label-clip" aria-hidden="true">
                  <span className="nav-label-current">{link.label}</span>
                  <span className="nav-label-copy">{link.label}</span>
                </span>
              </Link>
            );
          })}
          <div className="nav-actions">
            <Link className="button button-nav-login" href="/connexion" onClick={() => setOpen(false)}>Se connecter</Link>
            <Link className="button button-nav-start" href="/inscription" onClick={() => setOpen(false)}>Commencer</Link>
          </div>
        </nav>
      </div>
    </header>
  );
}

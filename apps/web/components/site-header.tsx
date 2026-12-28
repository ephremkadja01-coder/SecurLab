"use client";

import { useState } from "react";
import Link from "next/link";
import { fr } from "@/lib/i18n/fr";

const links = [
  { href: "/labs", label: fr.navigation.labs },
  { href: "/classement", label: fr.navigation.leaderboard },
  { href: "/dashboard", label: fr.navigation.dashboard },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="brand" href="/" aria-label="SecurLab, accueil">
          <span className="brand-mark" aria-hidden="true">S</span> SecurLab
        </Link>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="main-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">{open ? "Fermer" : "Ouvrir"} le menu</span>
          <span aria-hidden="true">{open ? "×" : "☰"}</span>
        </button>
        <nav id="main-navigation" className={`main-nav${open ? " is-open" : ""}`} aria-label="Navigation principale">
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}</Link>
          ))}
          <Link className="button button-small button-outline" href="/connexion" onClick={() => setOpen(false)}>{fr.navigation.login}</Link>
          <Link className="button button-small button-primary" href="/inscription" onClick={() => setOpen(false)}>{fr.navigation.signup}</Link>
        </nav>
      </div>
    </header>
  );
}

"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { LabDetail, LeaderboardEntry } from "@securlab/types";

function makePath(values: number[], top: number, span: number) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(max - min, 1);
  return values.map((value, index) => {
    const x = values.length < 2 ? 50 : (index / (values.length - 1)) * 100;
    const y = top + (1 - (value - min) / range) * span;
    return `${index === 0 ? "M" : "L"}${x} ${y}`;
  }).join(" ");
}

const categoryNames: Record<LabDetail["category"], string> = {
  injection_sql: "Injection SQL",
  xss: "Sécurité web",
  authentification: "Authentification",
  idor: "Contrôle d’accès",
  injection_commandes: "Injection de commandes",
  televersement: "Téléversement de fichiers",
  csrf: "Requêtes intersites",
  ssrf: "Requêtes serveur",
};

export function HeroScene({ labs, leaderboard }: { labs: LabDetail[]; leaderboard: LeaderboardEntry[] }) {
  const stageRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const device = stage?.querySelector<HTMLElement>(".laptop-device");
    if (!stage || !device || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const context = gsap.context(() => {
      const tracePaths = gsap.utils.toArray<SVGPathElement>(".chart-trace");
      tracePaths.forEach((path) => {
        gsap.fromTo(path, { opacity: 0.72 }, { opacity: 1, duration: 0.8, ease: "power2.out", delay: 0.25 });
      });

      gsap.fromTo(".laptop-screen", { rotationX: -14 }, { rotationX: 0, duration: 0.9, ease: "power3.out", delay: 0.1, immediateRender: false });
      gsap.to(device, { y: -5, duration: 3.6, repeat: -1, yoyo: true, ease: "sine.inOut" });
      gsap.to(device, {
        x: () => window.matchMedia("(max-width: 640px)").matches ? 0 : -Math.min(110, stage.clientWidth * 0.11),
        ease: "none",
        scrollTrigger: {
          trigger: stage,
          start: "top 85%",
          end: "bottom 15%",
          scrub: 0.7,
          invalidateOnRefresh: true,
        },
      });
      gsap.fromTo(".chart-bar", { scaleY: 0.82 }, { scaleY: 1, duration: 0.75, stagger: 0.07, ease: "back.out(1.2)", delay: 0.35 });
      gsap.fromTo(".donut-segment", { opacity: 0.72 }, { opacity: 1, duration: 0.65, stagger: 0.12, ease: "power2.out", delay: 0.35 });
      gsap.fromTo(".terminal-line", { y: 3, opacity: 0.7 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.12, ease: "power2.out", delay: 0.3 });

      const signal = stage.querySelector<SVGPathElement>(".chart-trace-live");
      if (signal) {
        const length = signal.getTotalLength();
        gsap.set(signal, { strokeDasharray: `${length * 0.2} ${length}`, strokeDashoffset: length });
        gsap.to(signal, { strokeDashoffset: -length, duration: 8, repeat: -1, ease: "none", delay: 2.4 });
      }

      const tiltX = gsap.quickTo(device, "rotationX", { duration: 0.65, ease: "power3.out" });
      const tiltY = gsap.quickTo(device, "rotationY", { duration: 0.65, ease: "power3.out" });
      const move = (event: PointerEvent) => {
        if (event.pointerType === "touch") return;
        const bounds = stage.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        tiltX(-y * 4);
        tiltY(-4 + x * 12);
      };
      const reset = () => { tiltX(0); tiltY(-4); };
      const touch = (event: PointerEvent) => {
        if (event.pointerType !== "touch") return;
        const bounds = stage.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        tiltX(2);
        tiltY(-4 + x * 6);
      };
      stage.addEventListener("pointermove", move);
      stage.addEventListener("pointerleave", reset);
      stage.addEventListener("pointerdown", touch);
      stage.addEventListener("pointerup", reset);
      stage.addEventListener("pointercancel", reset);
      return () => {
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerleave", reset);
        stage.removeEventListener("pointerdown", touch);
        stage.removeEventListener("pointerup", reset);
        stage.removeEventListener("pointercancel", reset);
      };
    }, stage);

    return () => context.revert();
  }, []);

  const categories = [...new Set(labs.map((lab) => lab.category))];
  const circumference = 2 * Math.PI * 39;
  let arcOffset = 0;
  const categoryArcs = categories.map((category) => {
    const count = labs.filter((lab) => lab.category === category).length;
    const arcLength = circumference * count / Math.max(labs.length, 1);
    const arc = { category, count, arcLength, offset: arcOffset };
    arcOffset += arcLength;
    return arc;
  });
  const pointsPath = makePath(leaderboard.map((entry) => entry.points), 13, 31);
  const solvesPath = makePath(leaderboard.map((entry) => entry.solvedLabs), 52, 29);
  const maxPoints = Math.max(...labs.map((lab) => lab.points), 1);

  return (
    <div className="laptop-stage" ref={stageRef}>
      <div className="laptop-hud laptop-hud-left" aria-hidden="true"><span>01 / RÉSEAU</span><strong>ISOLÉ</strong><i /></div>
      <div className="laptop-hud laptop-hud-right" aria-hidden="true"><span>02 / SESSION</span><strong>CHIFFRÉE</strong><i /></div>
      <div className="laptop-device">
        <div className="laptop-screen">
          <div className="dashboard-screen">
            <div className="screen-heading"><strong>SECURLAB</strong><span className="screen-live"><i />Vue d’ensemble · isolée</span></div>
            <div className="dashboard-grid">
              <section className="screen-panel screen-traffic" aria-label="Points et labs résolus dans le classement actuel">
                <h2>Résultats du classement</h2>
                <svg viewBox="0 0 100 88" role="img" aria-label="Courbes des points et labs résolus par membre">
                  <path className="chart-gridline" d="M0 20H100M0 48H100M0 76H100" />
                  <path className="chart-trace chart-trace-cyan" d={pointsPath} />
                  <path className="chart-trace-live" d={pointsPath} />
                  <path className="chart-trace chart-trace-pale" d={solvesPath} />
                </svg>
                <div className="chart-key"><span>Points</span><span>Labs résolus</span></div>
              </section>
              <section className="screen-panel screen-ring" aria-label={`Répartition des ${labs.length} labs du catalogue par catégorie`}>
                <h2>Labs au catalogue</h2>
                <div className="ring-wrap">
                  <svg viewBox="0 0 100 100" role="img" aria-label="Répartition des catégories du catalogue">
                    <circle className="donut-track" cx="50" cy="50" r="39" />
                    <g transform="rotate(-90 50 50)">
                      {categoryArcs.map((arc, index) => (
                        <circle
                          className={`donut-segment donut-segment-${index % 4}`}
                          key={arc.category}
                          cx="50"
                          cy="50"
                          r="39"
                          strokeDasharray={`${arc.arcLength} ${circumference}`}
                          strokeDashoffset={-arc.offset}
                          data-circumference={circumference}
                          data-arc-length={arc.arcLength}
                        />
                      ))}
                    </g>
                  </svg>
                  <strong>{labs.length}</strong>
                </div>
                <p>Catégories documentées</p>
              </section>
              <section className="screen-panel screen-bars" aria-label="Points associés aux labs du catalogue">
                <h2>Points par lab</h2>
                <div className="bar-chart">
                  {labs.map((lab) => (
                    <div className="bar-column" key={lab.id}>
                      <span className="chart-bar" style={{ height: `${(lab.points / maxPoints) * 100}%` }} />
                      <span className="bar-caption">{categoryNames[lab.category]}</span>
                    </div>
                  ))}
                </div>
              </section>
              <section className="screen-panel screen-terminal" aria-label="Résumé du lab sélectionné">
                <h2>Dossier sélectionné</h2>
                <p className="terminal-line"><span>$</span> analyser le catalogue</p>
                <p className="terminal-line"><span>$</span> {labs.length} labs documentés</p>
                <p className="terminal-line"><span>$</span> {labs[0]?.title ?? "Catalogue"}</p>
                <p className="terminal-line"><span>$</span> {labs[0]?.points ?? 0} points associés</p>
              </section>
            </div>
          </div>
        </div>
        <div className="laptop-base" aria-hidden="true"><div /></div>
      </div>
    </div>
  );
}

"use client";

import { useLayoutEffect } from "react";
import { gsap } from "gsap";

function closest(target: EventTarget | null, selector: string) {
  return target instanceof Element ? target.closest<HTMLElement>(selector) : null;
}

function stayedInside(event: Event, element: HTMLElement) {
  const relatedTarget = "relatedTarget" in event ? event.relatedTarget : null;
  return relatedTarget instanceof Node && element.contains(relatedTarget);
}

export function ButtonMotion() {
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const buttonEnter = (event: Event) => {
      const button = closest(event.target, ".button");
      if (!button || button.matches(":disabled") || stayedInside(event, button)) return;
      if (event instanceof PointerEvent) {
        const bounds = button.getBoundingClientRect();
        button.style.setProperty("--hotspot-x", `${event.clientX - bounds.left}px`);
        button.style.setProperty("--hotspot-y", `${event.clientY - bounds.top}px`);
      } else {
        button.style.setProperty("--hotspot-x", "50%");
        button.style.setProperty("--hotspot-y", "50%");
      }
      gsap.to(button, { "--fill-size": "155%", y: -2, duration: 0.42, ease: "power3.out", overwrite: "auto" });
    };

    const buttonLeave = (event: Event) => {
      const button = closest(event.target, ".button");
      if (!button || stayedInside(event, button)) return;
      button.style.setProperty("--button-magnet-x", "0px");
      button.style.setProperty("--button-magnet-y", "0px");
      gsap.to(button, { "--fill-size": "0%", y: 0, duration: 0.38, ease: "power3.out", overwrite: "auto" });
    };

    const buttonMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const button = closest(event.target, ".button");
      if (!button || button.matches(":disabled")) return;
      const bounds = button.getBoundingClientRect();
      button.style.setProperty("--hotspot-x", `${event.clientX - bounds.left}px`);
      button.style.setProperty("--hotspot-y", `${event.clientY - bounds.top}px`);
      button.style.setProperty("--button-magnet-x", `${((event.clientX - bounds.left) / bounds.width - 0.5) * 7}px`);
      button.style.setProperty("--button-magnet-y", `${((event.clientY - bounds.top) / bounds.height - 0.5) * 5 - 2}px`);
    };

    const navEnter = (event: Event) => {
      const link = closest(event.target, ".nav-link");
      if (!link || stayedInside(event, link)) return;
      const current = link.querySelector<HTMLElement>(".nav-label-current");
      const copy = link.querySelector<HTMLElement>(".nav-label-copy");
      if (!current || !copy) return;
      gsap.to(current, { yPercent: -100, duration: 0.24, ease: "power2.inOut" });
      gsap.to(copy, { yPercent: -100, duration: 0.24, ease: "power2.inOut" });
    };

    const navLeave = (event: Event) => {
      const link = closest(event.target, ".nav-link");
      if (!link || stayedInside(event, link)) return;
      gsap.to(link.querySelectorAll(".nav-label-current, .nav-label-copy"), { yPercent: 0, duration: 0.24, ease: "power2.inOut" });
    };

    const rowEnter = (event: Event) => {
      const row = closest(event.target, ".lab-row");
      if (!row || stayedInside(event, row)) return;
      const fill = row.querySelector<HTMLElement>(".lab-row-fill");
      const title = row.querySelector<HTMLElement>("h3");
      if (!fill || !title) return;
      if (event instanceof PointerEvent) {
        const bounds = row.getBoundingClientRect();
        fill.style.transformOrigin = `${Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100))}% 50%`;
      }
      gsap.to(fill, { scaleX: 1, duration: 0.48, ease: "power3.out", overwrite: "auto" });
      gsap.to(title, { x: 12, duration: 0.32, ease: "power3.out", overwrite: "auto" });
    };

    const rowLeave = (event: Event) => {
      const row = closest(event.target, ".lab-row");
      if (!row || stayedInside(event, row)) return;
      gsap.to(row.querySelector(".lab-row-fill"), { scaleX: 0, duration: 0.35, ease: "power2.out", overwrite: "auto" });
      gsap.to(row.querySelector("h3"), { x: 0, duration: 0.3, ease: "power2.out", overwrite: "auto" });
    };

    const tileEnter = (event: Event) => {
      const tile = closest(event.target, ".lab-tile");
      if (!tile || stayedInside(event, tile)) return;
      const art = tile.querySelector<SVGElement>(".lab-tile-artwork");
      const title = tile.querySelector<HTMLElement>("h3");
      gsap.to(tile, { y: -7, duration: 0.36, ease: "power3.out", overwrite: "auto" });
      if (art) gsap.to(art, { scale: 1.035, duration: 0.55, ease: "power3.out", transformPerspective: 700, overwrite: "auto" });
      if (title) gsap.to(title, { x: 5, duration: 0.32, ease: "power3.out", overwrite: "auto" });
    };

    const tileMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const tile = closest(event.target, ".lab-tile");
      if (!tile) return;
      const art = tile.querySelector<SVGElement>(".lab-tile-artwork");
      if (!art) return;
      const bounds = tile.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      gsap.to(art, { rotateY: x * -13, rotateX: y * 10, duration: 0.38, ease: "power3.out", transformPerspective: 700, overwrite: "auto" });
    };

    const tileLeave = (event: Event) => {
      const tile = closest(event.target, ".lab-tile");
      if (!tile || stayedInside(event, tile)) return;
      gsap.to(tile, { y: 0, duration: 0.38, ease: "power3.out", overwrite: "auto" });
      gsap.to(tile.querySelector(".lab-tile-artwork"), { rotateY: 0, rotateX: 0, scale: 1, duration: 0.48, ease: "power3.out", overwrite: "auto" });
      gsap.to(tile.querySelector("h3"), { x: 0, duration: 0.3, ease: "power3.out", overwrite: "auto" });
    };

    document.addEventListener("pointerover", buttonEnter);
    document.addEventListener("pointerout", buttonLeave);
    document.addEventListener("focusin", buttonEnter);
    document.addEventListener("focusout", buttonLeave);
    document.addEventListener("pointermove", buttonMove);
    document.addEventListener("pointerdown", buttonEnter);
    document.addEventListener("pointerup", buttonLeave);
    document.addEventListener("pointerover", navEnter);
    document.addEventListener("pointerout", navLeave);
    document.addEventListener("focusin", navEnter);
    document.addEventListener("focusout", navLeave);
    document.addEventListener("pointerover", rowEnter);
    document.addEventListener("pointerout", rowLeave);
    document.addEventListener("pointerdown", rowEnter);
    document.addEventListener("pointerup", rowLeave);
    document.addEventListener("pointerover", tileEnter);
    document.addEventListener("pointerout", tileLeave);
    document.addEventListener("focusin", tileEnter);
    document.addEventListener("focusout", tileLeave);
    document.addEventListener("pointermove", tileMove);

    return () => {
      document.removeEventListener("pointerover", buttonEnter);
      document.removeEventListener("pointerout", buttonLeave);
      document.removeEventListener("focusin", buttonEnter);
      document.removeEventListener("focusout", buttonLeave);
      document.removeEventListener("pointermove", buttonMove);
      document.removeEventListener("pointerdown", buttonEnter);
      document.removeEventListener("pointerup", buttonLeave);
      document.removeEventListener("pointerover", navEnter);
      document.removeEventListener("pointerout", navLeave);
      document.removeEventListener("focusin", navEnter);
      document.removeEventListener("focusout", navLeave);
      document.removeEventListener("pointerover", rowEnter);
      document.removeEventListener("pointerout", rowLeave);
      document.removeEventListener("pointerdown", rowEnter);
      document.removeEventListener("pointerup", rowLeave);
      document.removeEventListener("pointerover", tileEnter);
      document.removeEventListener("pointerout", tileLeave);
      document.removeEventListener("focusin", tileEnter);
      document.removeEventListener("focusout", tileLeave);
      document.removeEventListener("pointermove", tileMove);
    };
  }, []);

  return null;
}

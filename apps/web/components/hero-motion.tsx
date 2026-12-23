"use client";

import { useEffect } from "react";
import { gsap } from "gsap";

export function HeroMotion() {
  useEffect(() => {
    const element = document.querySelector<HTMLElement>(".hero-layout");
    if (!element) return;

    const context = gsap.context(() => {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.fromTo(
        ".hero-enter",
        { autoAlpha: reducedMotion ? 1 : 0, y: reducedMotion ? 0 : 18 },
        { autoAlpha: 1, y: 0, duration: reducedMotion ? 0 : 0.65, stagger: 0.11, ease: "power2.out" },
      );
      if (!reducedMotion) {
        gsap.fromTo(".terminal-card", { autoAlpha: 0, y: 24, rotateY: -30, rotateX: 14 }, {
          autoAlpha: 1, y: 0, rotateY: -12, rotateX: 6, duration: 1.05, delay: 0.12, ease: "power3.out",
        });
        gsap.to(".terminal-card", { y: -7, duration: 2.8, delay: 1.2, repeat: -1, yoyo: true, ease: "sine.inOut" });
        gsap.to(".cyber-cube", { rotateX: 360, rotateY: 360, duration: 18, repeat: -1, ease: "none" });
        gsap.to(".scene-ring-one", { rotateZ: 360, duration: 32, repeat: -1, ease: "none" });
        gsap.to(".scene-ring-two", { rotateZ: -360, duration: 25, repeat: -1, ease: "none" });
        gsap.fromTo(".terminal-line", { autoAlpha: 0, x: -8 }, {
          autoAlpha: 1, x: 0, duration: 0.35, stagger: 0.18, delay: 0.35,
        });
      }
    }, element);

    return () => context.revert();
  }, []);

  return null;
}

"use client";

import { useEffect } from "react";

/* Landing-page scroll choreography:
   - reveals `.reveal` / `.reveal-group` / directional variants on enter
   - toggles the sticky nav's `.scrolled` state
   - scrollspy: highlights the nav link for the section in view
   - drives the top scroll-progress bar
   Uses a rAF-throttled scroll check so nothing is skipped on fast jumps. */
export default function ScrollReveal() {
  useEffect(() => {
    const els = Array.from(
      document.querySelectorAll(".reveal, .reveal-group, .reveal-l, .reveal-r, .reveal-scale")
    );
    const nav = document.querySelector(".bp-nav");
    const navLinks = Array.from(document.querySelectorAll(".bp-nav-links a"));
    const sections = navLinks
      .map((a) => {
        const href = a.getAttribute("href") || "";
        const sec = href.startsWith("#") && href.length > 1 ? document.querySelector(href) : null;
        return sec ? { a, sec } : null;
      })
      .filter(Boolean);
    const bar = document.querySelector(".bp-progress-bar");
    const parallax = Array.from(document.querySelectorAll("[data-parallax]"));

    const scrollY = () =>
      window.scrollY || document.scrollingElement?.scrollTop || document.body.scrollTop || 0;

    const run = () => {
      const vh = window.innerHeight;
      const trigger = vh * 0.88;

      for (const el of els) {
        if (!el.classList.contains("in") && el.getBoundingClientRect().top < trigger) {
          el.classList.add("in");
        }
      }

      const y = scrollY();
      if (nav) nav.classList.toggle("scrolled", y > 24);

      // scroll progress
      if (bar) {
        const doc = document.documentElement;
        const max = (doc.scrollHeight || document.body.scrollHeight) - vh;
        bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      }

      // scrollspy
      if (sections.length) {
        let current = null;
        for (const { a, sec } of sections) {
          const r = sec.getBoundingClientRect();
          if (r.top <= vh * 0.42 && r.bottom > vh * 0.42) current = a;
        }
        navLinks.forEach((a) => a.classList.toggle("active", a === current));
      }

      // gentle parallax for decorative elements
      for (const p of parallax) {
        const speed = parseFloat(p.getAttribute("data-parallax")) || 0.08;
        p.style.transform = `translate3d(0, ${(-y * speed).toFixed(1)}px, 0)`;
      }
    };

    // rAF-coalesced when available, but fall back to a direct call so it still
    // updates when rAF is throttled (e.g. background/hidden tabs)
    let scheduled = false;
    const onScroll = () => {
      if (scheduled) return;
      scheduled = true;
      const raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame : (fn) => fn();
      raf(() => { scheduled = false; run(); });
    };

    run();
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", run);
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", run);
    };
  }, []);

  return null;
}

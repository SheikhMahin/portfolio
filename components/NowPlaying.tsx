"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CHAPTERS } from "@/data/portfolio";

// A small player-style bar that shows which "track" (section) you're in.
// It also sets --accent on <html>, which tints the light leaks and a few UI details.
export function NowPlaying() {
  const [activeId, setActiveId] = useState(CHAPTERS[0].id);
  const [open, setOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const progressRef = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const sections = CHAPTERS.map((c) => document.getElementById(c.id)).filter(
      (el): el is HTMLElement => !!el
    );

    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (hit) setActiveId(hit.target.id);
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );
    sections.forEach((s) => io.observe(s));

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? window.scrollY / max : 0;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${ratio})`;
      const nextVisible = window.scrollY > window.innerHeight * 0.6;
      setVisible(nextVisible);
      if (!nextVisible) setOpen(false);

      if (window.scrollY < window.innerHeight * 0.35) {
        setActiveId(CHAPTERS[0].id);
      } else if (
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 48
      ) {
        setActiveId(CHAPTERS[CHAPTERS.length - 1].id);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const active = CHAPTERS.find((c) => c.id === activeId) ?? CHAPTERS[0];

  useEffect(() => {
    // Sync to Side A's currently selected project accent when entering Side A.
    const nextAccent =
      active.id === "side-a"
        ? document.getElementById("side-a")?.dataset.activeAccent || active.accent
        : active.accent;
    document.documentElement.style.setProperty("--accent", nextAccent);
  }, [active]);

  return (
    <div
      ref={containerRef}
      className={`fixed bottom-4 left-4 z-40 transition-[opacity,transform] duration-500 sm:bottom-6 sm:left-6 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <AnimatePresence>
        {open && (
          <motion.ol
            id="tracklist-menu"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="mb-2 w-64 overflow-hidden rounded-xl border border-line bg-charcoal/95 py-1.5 backdrop-blur-xl"
          >
            {CHAPTERS.map((c) => (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  onClick={() => setOpen(false)}
                  className={`flex items-baseline gap-3 px-3.5 py-2 text-[13px] transition-colors hover:bg-bone/5 ${
                    c.id === activeId ? "text-bone" : "text-tape"
                  }`}
                >
                  <span className="font-mono text-[11px]" style={{ color: c.id === activeId ? c.accent : undefined }}>
                    {c.number}
                  </span>
                  {c.title}
                </a>
              </li>
            ))}
          </motion.ol>
        )}
      </AnimatePresence>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="tracklist-menu"
        className="relative flex items-center gap-3 overflow-hidden rounded-full border border-line bg-charcoal/85 py-2 pl-2.5 pr-4 text-left backdrop-blur-xl transition-colors hover:border-bone/25"
      >
        <span
          className="grid h-6 w-6 place-items-center rounded-full text-[9px] text-obsidian transition-colors duration-700"
          style={{ backgroundColor: "var(--accent)" }}
          aria-hidden="true"
        >
          ▶
        </span>
        <span className="flex flex-col leading-tight">
          <span className="font-mono text-[10px] text-tape">Track {active.number}/06</span>
          <span className="text-[13px]">{active.title}</span>
        </span>
        <span
          ref={progressRef}
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-px origin-left"
          style={{ backgroundColor: "var(--accent)", transform: "scaleX(0)" }}
        />
      </button>
    </div>
  );
}

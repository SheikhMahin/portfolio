"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PROJECTS, type Project } from "@/data/portfolio";
import { Cover } from "@/components/Cover";
import { SectionHead } from "@/components/SectionHead";
import { ProjectDrawer } from "@/components/ProjectDrawer";
import { useAudioEngine } from "@/components/AudioProvider";

export function SideA() {
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState<Project | null>(null);
  const { playProjectChime } = useAudioEngine();
  const current = PROJECTS[selected];

  function cue(i: number) {
    if (i === selected) return;
    setSelected(i);
    playProjectChime(PROJECTS[i].chime);
    document.documentElement.style.setProperty("--accent", PROJECTS[i].accent);
  }

  return (
    <section
      id="side-a"
      data-active-accent={current.accent}
      aria-labelledby="side-a-title"
      className="relative mx-auto max-w-[1320px] px-5 py-24 sm:px-8 sm:py-32"
    >
      <SectionHead
        id="side-a-title"
        number="02"
        kicker="Side A"
        title="Shipped work"
        note="Five things I've built or am still building. Hover a track to cue it, click for the full notes."
      />

      <div className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-12">
        <ol className="lg:col-span-7">
          {PROJECTS.map((p, i) => {
            const active = i === selected;
            return (
              <li key={p.slug} className="relative border-b border-line first:border-t">
                {active && (
                  <motion.span
                    layoutId="track-highlight"
                    className="absolute inset-0 -z-0 hidden bg-bone/[0.035] lg:block"
                    transition={{ type: "spring", stiffness: 380, damping: 34 }}
                  />
                )}
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onPointerEnter={() => cue(i)}
                  onFocus={() => cue(i)}
                  onClick={() => {
                    cue(i);
                    setOpen(p);
                  }}
                  className="group relative grid w-full grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-3 px-1 py-5 text-left sm:grid-cols-[3.25rem_1fr_auto] sm:px-3 sm:py-6"
                >
                  <span
                    className="font-mono text-[12px] transition-colors"
                    style={{ color: active ? p.accent : "var(--color-tape)" }}
                  >
                    {active ? <PlayingBars color={p.accent} /> : p.number}
                  </span>
                  <span>
                    <span className="block font-display text-[clamp(1.5rem,3vw,2.3rem)] font-semibold leading-tight tracking-[-0.02em] transition-transform duration-300 group-hover:translate-x-1">
                      {p.title}
                    </span>
                    <span className="mt-1 block text-[14.5px] text-tape">
                      {p.oneLiner}
                    </span>
                  </span>
                  <span className="font-mono text-[12px] text-tape">{p.length}</span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Preview stage, desktop only. On phones the drawer shows the cover. */}
        <div className="hidden lg:col-span-5 lg:block">
          <div className="sticky top-24">
            <div className="relative aspect-square">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={current.slug}
                  initial={{ opacity: 0, scale: 0.97, rotate: -1.5 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0"
                >
                  <Cover project={current} className="h-full w-full" />
                </motion.div>
              </AnimatePresence>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-[14px]">
              <div>
                <dt className="font-mono text-[11px] text-tape">Role</dt>
                <dd>{current.role}</dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] text-tape">Status</dt>
                <dd>{current.status}{current.domain ? ` · ${current.domain}` : ""}</dd>
              </div>
              <div className="col-span-2">
                <dt className="font-mono text-[11px] text-tape">Stack</dt>
                <dd className="text-bone/85">{current.stack.join(", ")}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => setOpen(current)}
              className="mt-6 inline-flex items-center gap-2 border-b pb-0.5 text-[14px] transition-colors"
              style={{ borderColor: current.accent }}
            >
              Read the notes on {current.title} <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>

      <ProjectDrawer project={open} onClose={() => setOpen(null)} />
    </section>
  );
}

function PlayingBars({ color }: { color: string }) {
  return (
    <span className="eq inline-flex h-3 items-end gap-[2px]" data-on="true" aria-hidden="true">
      {[0.6, 1, 0.75].map((h, i) => (
        <span key={i} className="block w-[2px] rounded-full" style={{ height: `${h * 12}px`, background: color }} />
      ))}
    </span>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Pause, Play, SkipForward } from "lucide-react";
import { useAudioEngine } from "@/components/AudioProvider";

const ease = [0.22, 1, 0.36, 1] as const;

function MaskedLine({ children, delay }: { children: React.ReactNode; delay: number }) {
  return (
    <span className="block overflow-hidden pb-[0.06em]">
      <motion.span
        className="block"
        initial={{ y: "105%" }}
        animate={{ y: 0 }}
        transition={{ duration: 1.1, delay, ease }}
      >
        {children}
      </motion.span>
    </span>
  );
}

const SPECTRUM_COLORS = [
  "#9B51E0", "#9B51E0", "#00D1FF", "#00D1FF",
  "#00D1FF", "#E60039", "#E60039", "#FF4D00",
  "#FF4D00", "#FF4D00", "#F2C94C", "#F2C94C",
  "#00D1FF", "#9B51E0", "#FF4D00", "#F2C94C",
];

export function Hero() {
  const {
    audioEnabled,
    autoplayBlocked,
    isPlaying,
    tracks,
    currentIndex,
    playProjectChime,
    togglePlayPause,
    nextTrack,
    unlockPlayback,
    getFrequencyBars,
  } = useAudioEngine();

  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const currentTrack = tracks[currentIndex] ?? null;

  useEffect(() => {
    if (!audioEnabled) {
      barRefs.current.forEach((b, i) => {
        if (b) b.style.transform = `scaleY(${0.18 + (i % 3) * 0.06})`;
      });
      return;
    }

    let raf = 0;
    const tick = () => {
      const levels = getFrequencyBars(16);
      barRefs.current.forEach((b, i) => {
        if (!b) return;
        b.style.transform = `scaleY(${Math.max(0.16, Math.min(1, levels[i] ?? 0.2))})`;
      });
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [audioEnabled, getFrequencyBars]);

  return (
    <section
      id="overture"
      aria-labelledby="hero-title"
      className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 48% at 46% 52%, rgba(8,8,10,0.42) 0%, rgba(8,8,10,0.08) 65%, rgba(8,8,10,0) 100%), linear-gradient(180deg, rgba(8,8,10,0.62) 0%, rgba(8,8,10,0) 20%, rgba(8,8,10,0.06) 55%, rgba(8,8,10,0.46) 84%, rgba(8,8,10,0) 100%)",
        }}
      />

      <div className="relative mx-auto grid w-full max-w-[1320px] gap-8 px-5 pb-12 pt-32 sm:px-8 sm:pb-16 lg:grid-cols-12 lg:items-end lg:gap-y-10">
        <div className="lg:col-span-12">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.1 }}
            className="mb-5 text-[15px] text-bone/75"
          >
            Engineer, AI builder and musician. Based in Dhaka.
          </motion.p>

          <h1
            id="hero-title"
            className="font-display text-[clamp(2.6rem,9.4vw,9rem)] font-extrabold uppercase leading-[0.88] tracking-[-0.045em]"
          >
            <MaskedLine delay={0.15}>Sk. Mahin</MaskedLine>
            <MaskedLine delay={0.27}>
              Rahman<span className="text-[var(--accent)] transition-colors duration-700">.</span>
            </MaskedLine>
          </h1>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.55, ease }}
          className="lg:col-span-6 lg:col-start-7"
        >
          <p className="max-w-[40ch] text-[17px] leading-relaxed text-bone/85 sm:text-[18px]">
            Engineering AI systems, full-stack products, and 3D worlds, composed
            with the instincts of a musician.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#side-a"
              onClick={() => playProjectChime([293.66, 369.99, 440.0])}
              className="group inline-flex items-center gap-2.5 rounded-full bg-bone py-2.5 pl-3 pr-5 text-[14px] font-medium text-obsidian transition-colors hover:bg-[var(--accent)]"
            >
              <span className="grid h-6 w-6 place-items-center rounded-full bg-obsidian text-[9px] text-bone">
                ▶
              </span>
              Play selected works
            </a>
            <a
              href="#outro"
              className="inline-flex items-center gap-2 rounded-full border border-bone/25 px-5 py-2.5 text-[14px] text-bone transition-colors hover:border-bone/60"
            >
              Contact / collaborate <span aria-hidden="true">↗</span>
            </a>

            {autoplayBlocked && !isPlaying && currentTrack && (
              <button
                type="button"
                data-audio-control="true"
                onClick={() => void unlockPlayback()}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/60 bg-[var(--accent)]/15 px-4 py-2.5 font-mono text-[11.5px] text-bone backdrop-blur-md transition-colors hover:bg-[var(--accent)]/25"
              >
                <Play className="h-3 w-3 fill-current text-[var(--accent)]" aria-hidden="true" />
                <span>Play {currentTrack.author}</span>
              </button>
            )}
          </div>
        </motion.div>
      </div>

      {/* Bottom bar with live Radiohead cosmic frequency visualizer strip */}
      <div className="relative mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-3 border-t border-bone/10 px-5 py-4 font-mono text-[11px] text-tape sm:px-8">
        <span className="shrink-0">01 · Overture</span>

        {currentTrack && (
          <div
            data-audio-control="true"
            className="flex min-w-0 items-center gap-2.5 rounded-full border border-line/80 bg-charcoal/55 px-3 py-1 backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => void togglePlayPause()}
              aria-label={isPlaying ? "Pause music" : "Play music"}
              className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-bone transition-colors hover:text-[var(--accent)]"
            >
              {isPlaying ? (
                <Pause className="h-3 w-3 fill-current" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              )}
            </button>

            <span className="hidden h-3.5 items-end gap-[2px] sm:flex" aria-hidden="true">
              {SPECTRUM_COLORS.map((color, idx) => (
                <span
                  key={idx}
                  ref={(el) => {
                    barRefs.current[idx] = el;
                  }}
                  className="block h-3.5 w-[2px] origin-bottom rounded-full"
                  style={{
                    backgroundColor: audioEnabled ? color : "#54525e",
                    transform: "scaleY(0.2)",
                  }}
                />
              ))}
            </span>

            <span className="max-w-[155px] truncate text-[10.5px] text-bone/85 sm:max-w-[230px]">
              {currentTrack.title}
              <span className="hidden text-tape md:inline"> · {currentTrack.author}</span>
            </span>

            <button
              type="button"
              onClick={() => void nextTrack()}
              aria-label="Next track"
              title="Next track"
              className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-tape transition-colors hover:text-bone"
            >
              <SkipForward className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )}

        <a href="#side-a" className="shrink-0 transition-colors hover:text-bone">
          Scroll ↓
        </a>
      </div>
    </section>
  );
}

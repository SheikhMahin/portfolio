"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAudioEngine } from "@/components/AudioProvider";
import { AudioDeck } from "@/components/AudioDeck";

const NAV = [
  { href: "/#side-a", label: "Work" },
  { href: "/#signal-chain", label: "Stack" },
  { href: "/#side-b", label: "Studio" },
  { href: "/#liner-notes", label: "About" },
  { href: "/#outro", label: "Contact" },
];

export function TopBar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-500 ${
        scrolled
          ? "border-b border-line/80 bg-obsidian/75 backdrop-blur-xl"
          : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-[1320px] items-center gap-3 px-5 py-3.5 sm:gap-6 sm:px-8">
        <Link href="/" className="mr-auto flex min-w-0 items-baseline gap-3">
          <span className="truncate font-display text-[17px] font-semibold tracking-tight">
            Mahin Rahman
          </span>
          <span className="hidden font-mono text-[11px] text-tape lg:inline">
            Dhaka, BD · 23.8103° N
          </span>
          <span className="hidden font-mono text-[11px] text-tape xl:inline">
            · Founder @ Theta
          </span>
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-6 text-[14px] text-bone/75">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="transition-colors hover:text-bone">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <AudioPill />
      </div>
    </header>
  );
}

function AudioPill() {
  const {
    audioEnabled,
    autoplayBlocked,
    getFrequencyBars,
    tracks,
    currentIndex,
    sourceMode,
    isPlaying,
    isBuffering,
  } = useAudioEngine();
  const [deckOpen, setDeckOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const barsRef = useRef<(HTMLSpanElement | null)[]>([]);

  // Live reactive EQ bar heights synced to active music or synth
  useEffect(() => {
    if (!audioEnabled) {
      barsRef.current.forEach((bar) => {
        if (bar) bar.style.transform = "scaleY(0.28)";
      });
      return;
    }

    let raf = 0;
    const tick = () => {
      const levels = getFrequencyBars(4);
      barsRef.current.forEach((bar, i) => {
        if (!bar) return;
        bar.style.transform = `scaleY(${Math.max(0.22, Math.min(1, levels[i] ?? 0.3))})`;
      });
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [audioEnabled, getFrequencyBars]);

  const currentTrack = tracks[currentIndex] ?? null;

  let pillLabel = "Audio: off";
  let pillTooltip = "Open YouTube playlist and sound controls";
  let ariaLabel = "Audio is off — open YouTube playlist and sound controls";

  if (sourceMode === "youtube" && currentTrack) {
    if (isPlaying) {
      pillLabel = `Playing: ${currentTrack.title}`;
      pillTooltip = `${currentTrack.title} — ${currentTrack.author}`;
      ariaLabel = `Now playing ${currentTrack.title} by ${currentTrack.author} — open playlist controls`;
    } else if (autoplayBlocked) {
      pillLabel = `Tap to play: ${currentTrack.title}`;
      pillTooltip = `Tap anywhere to start ${currentTrack.title} — ${currentTrack.author}`;
      ariaLabel = `Tap to play ${currentTrack.title} by ${currentTrack.author} — open playlist controls`;
    } else if (isBuffering) {
      pillLabel = `Loading: ${currentTrack.title}`;
      pillTooltip = `Loading ${currentTrack.title} — ${currentTrack.author}`;
      ariaLabel = `Loading ${currentTrack.title} by ${currentTrack.author} — open playlist controls`;
    } else {
      pillLabel = `Paused: ${currentTrack.title}`;
      pillTooltip = `Paused: ${currentTrack.title} — ${currentTrack.author}`;
      ariaLabel = `Paused ${currentTrack.title} by ${currentTrack.author} — open playlist controls`;
    }
  } else if (sourceMode === "synth" && audioEnabled) {
    pillLabel = "Playing: Ambient Synth";
    pillTooltip = "Playing built-in generative ambient synth";
    ariaLabel = "Now playing Ambient Synth — open sound controls";
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        data-audio-control="true"
        onClick={() => setDeckOpen((o) => !o)}
        aria-expanded={deckOpen}
        aria-controls="audio-deck-panel"
        aria-label={ariaLabel}
        title={pillTooltip}
        className={`group flex min-w-0 max-w-[180px] shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[11px] transition-colors sm:max-w-[230px] sm:gap-2.5 sm:px-3.5 lg:max-w-[280px] ${
          audioEnabled || deckOpen
            ? "border-[var(--accent)]/60 bg-[var(--accent)]/12 text-bone"
            : "border-line bg-charcoal/70 text-tape hover:border-bone/30 hover:text-bone"
        }`}
      >
        <span className="flex h-3 shrink-0 items-end gap-[2px]" aria-hidden="true">
          {[0.55, 0.95, 0.7, 0.85].map((h, i) => (
            <span
              key={i}
              ref={(el) => {
                barsRef.current[i] = el;
              }}
              className="block w-[2px] origin-bottom rounded-full transition-[background-color] duration-300"
              style={{
                height: `${h * 12}px`,
                transform: "scaleY(0.28)",
                background: audioEnabled ? "var(--accent)" : "currentColor",
              }}
            />
          ))}
        </span>
        <span className="min-w-0 truncate">{pillLabel}</span>
      </button>

      <AudioDeck
        open={deckOpen}
        onClose={() => setDeckOpen(false)}
        triggerRef={triggerRef}
      />
    </>
  );
}

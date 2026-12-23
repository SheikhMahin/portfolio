"use client";

import { useRef, useState } from "react";
import { DEMOS, INFLUENCES, SOCIALS } from "@/data/portfolio";
import { SectionHead } from "@/components/SectionHead";
import { useAudioEngine } from "@/components/AudioProvider";

const NEEDLE_CHORD = [146.83, 220.0, 293.66, 369.99];

export function SideB() {
  const { audioEnabled, toggleAudio, playStudioChord } = useAudioEngine();
  const [playing, setPlaying] = useState<string | null>(null);
  const [tickerPaused, setTickerPaused] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const youtube = SOCIALS.find((s) => s.label === "SYRO Labs");

  async function dropNeedle() {
    playStudioChord(NEEDLE_CHORD);
    if (!audioEnabled) await toggleAudio();
  }

  function playDemo(side: string, src?: string) {
    if (!src) return;
    const el = audioRef.current;
    if (!el) return;
    if (playing === side) {
      el.pause();
      setPlaying(null);
      return;
    }
    el.src = src;
    void el.play().catch(() => setPlaying(null));
    setPlaying(side);
  }

  const spinning = audioEnabled || playing !== null;

  return (
    <section id="side-b" aria-labelledby="side-b-title" className="relative mx-auto max-w-[1320px] px-5 py-24 sm:px-8 sm:py-32">
      <SectionHead
        id="side-b-title"
        number="04"
        kicker="Side B"
        title="The studio"
        note="The part of me that isn’t on GitHub: songs, a guitar, and a YouTube channel."
      />

      <div className="mt-12 grid gap-4 lg:mt-16 lg:grid-cols-12">
        {/* Music card */}
        <article className="reveal relative overflow-hidden rounded-2xl border border-line bg-panel/90 p-6 sm:p-8 lg:col-span-7">
          <div className="grid gap-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
            <div>
              <p className="font-mono text-[11px] text-violet">Music & songwriting</p>
              <h3 className="mt-2 font-display text-[1.9rem] font-bold leading-tight tracking-[-0.02em]">
                Songs in two languages
              </h3>
              <p className="mt-4 max-w-[46ch] text-[15.5px] leading-relaxed text-bone/80">
                I play acoustic guitar, sing, and write in English and Bengali.
                The songs lean towards atmospheric indie and alt-rock, recorded
                and layered in FL Studio, cleaned up in Audacity.
              </p>
            </div>

            <button
              type="button"
              data-audio-control="true"
              onClick={() => void dropNeedle()}
              className="group relative mx-auto block h-44 w-44 shrink-0 sm:h-48 sm:w-48"
              aria-label={audioEnabled ? "Play a chord" : "Turn sound on and play a chord"}
            >
              <span
                className="vinyl absolute inset-0 rounded-full shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]"
                data-spinning={spinning}
              >
                <span className="absolute inset-[34%] rounded-full bg-violet">
                  <span className="absolute inset-[42%] rounded-full bg-obsidian" />
                  <span className="absolute left-1/2 top-[18%] -translate-x-1/2 font-mono text-[7px] text-obsidian">
                    SIDE B
                  </span>
                </span>
              </span>
              {/* Tonearm */}
              <span
                aria-hidden="true"
                className="absolute -right-2 -top-1 h-24 w-[3px] origin-top rounded-full bg-bone/70 transition-transform duration-700"
                style={{ transform: spinning ? "rotate(28deg)" : "rotate(8deg)" }}
              />
              <span className="absolute -bottom-7 left-1/2 w-max -translate-x-1/2 font-mono text-[10.5px] text-tape transition-colors group-hover:text-bone">
                {audioEnabled ? "Drop the needle" : "Drop the needle (sound on)"}
              </span>
            </button>
          </div>

          <ol className="mt-12 border-t border-line">
            {DEMOS.map((d) => (
              <li key={d.side} className="flex items-center gap-4 border-b border-line py-3">
                <button
                  type="button"
                  disabled={!d.src}
                  onClick={() => playDemo(d.side, d.src)}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-[10px] text-bone/80 transition-colors enabled:hover:border-violet disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={d.src ? `Play ${d.title}` : `${d.title}, recording not uploaded yet`}
                >
                  {playing === d.side ? "❚❚" : "▶"}
                </button>
                <span className="font-mono text-[11px] text-tape">{d.side}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px]">{d.title}</span>
                  <span className="block text-[12.5px] text-tape">{d.note}</span>
                </span>
                <span className="font-mono text-[10.5px] text-tape">{d.src ? "" : "Recording soon"}</span>
              </li>
            ))}
          </ol>
          <audio ref={audioRef} onEnded={() => setPlaying(null)} preload="none" />
        </article>

        {/* SYRO Labs */}
        <article className="reveal flex flex-col overflow-hidden rounded-2xl border border-line bg-panel/90 lg:col-span-5">
          <div className="relative aspect-video border-b border-line bg-[radial-gradient(120%_90%_at_30%_100%,rgba(230,0,57,0.35),transparent_60%),radial-gradient(90%_80%_at_90%_0%,rgba(155,81,224,0.25),transparent_60%)]">
            <div className="absolute inset-x-6 bottom-5 flex items-end justify-between">
              <span className="font-display text-3xl font-extrabold tracking-[-0.03em]">SYRO Labs</span>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-crimson text-[13px]">▶</span>
            </div>
            <div className="absolute left-6 top-5 h-[2px] w-[38%] bg-bone/15">
              <span className="block h-full w-1/3 bg-crimson" />
            </div>
          </div>
          <div className="flex flex-1 flex-col p-6 sm:p-8">
            <p className="font-mono text-[11px] text-crimson">YouTube</p>
            <p className="mt-2 text-[15.5px] leading-relaxed text-bone/80">
              My channel for developer tutorials, AI workflows, and short
              cinematic experiments that mix AI-directed visuals with music.
            </p>
            {youtube && (
              <a
                href={youtube.href}
                target="_blank"
                rel="noreferrer"
                className="mt-auto inline-flex w-fit items-center gap-2 pt-6 text-[14px]"
              >
                <span className="link">Visit the channel</span> ↗
                {youtube.placeholder && (
                  <span className="rounded border border-ochre/40 px-1.5 font-mono text-[9.5px] text-ochre">
                    link to confirm
                  </span>
                )}
              </a>
            )}
          </div>
        </article>

        {/* Influences */}
        <div className="reveal overflow-hidden rounded-2xl border border-line bg-panel/90 py-4 lg:col-span-12">
          <div className="flex items-center gap-4 sm:gap-5">
            <span className="shrink-0 pl-5 font-mono text-[11px] text-tape sm:pl-6">On the turntable</span>
            <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_6%,black_94%,transparent)]">
              <div
                className="ticker flex w-max gap-8 pr-8"
                data-paused={tickerPaused ? "true" : "false"}
              >
                {[...INFLUENCES, ...INFLUENCES].map((inf, i) => (
                  <span key={i} className="flex items-center gap-8 whitespace-nowrap text-[14px] text-bone/80" aria-hidden={i >= INFLUENCES.length}>
                    {inf}
                    <span className="h-1 w-1 rounded-full bg-violet" />
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTickerPaused((p) => !p)}
              aria-pressed={tickerPaused}
              aria-label={tickerPaused ? "Resume influences marquee" : "Pause influences marquee"}
              className="mr-4 shrink-0 rounded-full border border-line px-2.5 py-1 font-mono text-[10px] text-tape transition-colors hover:border-bone/30 hover:text-bone sm:mr-6"
            >
              {tickerPaused ? "Play" : "Pause"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

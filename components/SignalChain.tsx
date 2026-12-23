"use client";

import { useEffect, useRef, useState } from "react";
import { CHANNELS } from "@/data/portfolio";
import { SectionHead } from "@/components/SectionHead";
import { useAudioEngine } from "@/components/AudioProvider";

const LEDS = 12;

export function SignalChain() {
  const [solo, setSolo] = useState<number | null>(null);
  const [patched, setPatched] = useState<string | null>(null);
  const { audioEnabled, playPatchTone, getFrequencyBars } = useAudioEngine();
  const meters = useRef<(HTMLDivElement | null)[]>([]);

  // Drive the LED meters from the audio analyser while sound is on.
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const bars = audioEnabled ? getFrequencyBars(CHANNELS.length) : CHANNELS.map(() => 0.12);
      meters.current.forEach((m, i) => {
        if (!m) return;
        const lit = Math.round((solo !== null && solo !== i ? 0.05 : bars[i]) * LEDS);
        Array.from(m.children).forEach((led, j) => {
          (led as HTMLElement).style.opacity = j < lit ? "1" : "0.14";
        });
      });
      if (audioEnabled) raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [audioEnabled, getFrequencyBars, solo]);

  return (
    <section id="signal-chain" aria-labelledby="signal-title" className="relative mx-auto max-w-[1320px] px-5 py-24 sm:px-8 sm:py-32">
      <SectionHead
        id="signal-title"
        number="03"
        kicker="The Lab"
        title={<>The signal chain</>}
        note={
          <>
            What I work with, wired up like a mixing desk. Solo a channel, or
            press a jack to patch it in{audioEnabled ? "." : " (turn audio on to hear it)."}
          </>
        }
      />

      <div className="reveal mt-12 overflow-hidden rounded-2xl border border-line bg-panel/90 lg:mt-16">
        <div className="flex items-center justify-between border-b border-line px-5 py-3 font-mono text-[11px] text-tape">
          <span>Desk · 4 channels</span>
          <span className="flex items-center gap-2">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: audioEnabled ? "#3ddc84" : "#3a3944" }}
            />
            {audioEnabled ? "Signal live" : "Standby"}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-4">
          {CHANNELS.map((ch, i) => {
            const dimmed = solo !== null && solo !== i;
            return (
              <div
                key={ch.number}
                className={`flex flex-col border-line p-5 transition-opacity duration-300 sm:p-6 [&:not(:last-child)]:border-b sm:[&:nth-child(odd)]:border-r xl:border-b-0 xl:[&:not(:last-child)]:border-r ${
                  dimmed ? "opacity-35" : "opacity-100"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px]" style={{ color: ch.accent }}>
                      CH {ch.number}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold leading-tight">{ch.title}</h3>
                  </div>
                  <button
                    type="button"
                    data-audio-control="true"
                    aria-pressed={solo === i}
                    onClick={() => {
                      setSolo(solo === i ? null : i);
                      playPatchTone(i);
                    }}
                    className="rounded-md border px-2 py-1 font-mono text-[10px] transition-colors"
                    style={{
                      borderColor: solo === i ? ch.accent : "var(--color-line)",
                      background: solo === i ? ch.accent : "transparent",
                      color: solo === i ? "#08080A" : "var(--color-tape)",
                    }}
                  >
                    SOLO
                  </button>
                </div>

                {/* Signal path */}
                <ol className="mt-5 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-mono text-[10.5px] text-tape">
                  {ch.flow.map((f, j) => (
                    <li key={f} className="flex items-center gap-1.5">
                      {f}
                      {j < ch.flow.length - 1 && <span style={{ color: ch.accent }}>→</span>}
                    </li>
                  ))}
                </ol>

                <div className="mt-5 flex flex-1 gap-4">
                  {/* Jacks */}
                  <ul className="flex-1 space-y-0.5">
                    {ch.modules.map((m) => {
                      const key = `${i}-${m.name}`;
                      const on = patched === key;
                      return (
                        <li key={m.name}>
                          <button
                            type="button"
                            data-audio-control="true"
                            onClick={() => {
                              setPatched(on ? null : key);
                              playPatchTone(i);
                            }}
                            aria-pressed={on}
                            className="group flex w-full items-center gap-2.5 rounded-md py-1.5 pr-1 text-left"
                          >
                            <span
                              className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full border transition-colors"
                              style={{ borderColor: on ? ch.accent : "#3a3944" }}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full transition-colors"
                                style={{ background: on ? ch.accent : "#1d1c23" }}
                              />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[14px] leading-snug text-bone/90 group-hover:text-bone">
                                {m.name}
                              </span>
                              <span
                                className={`block overflow-hidden text-[12px] text-tape transition-[max-height,opacity] duration-300 ${
                                  on ? "max-h-6 opacity-100" : "max-h-0 opacity-0 group-hover:max-h-6 group-hover:opacity-100"
                                }`}
                              >
                                {m.note}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  {/* LED meter */}
                  <div
                    ref={(el) => {
                      meters.current[i] = el;
                    }}
                    aria-hidden="true"
                    className="flex w-2 flex-col-reverse gap-[3px] self-end"
                  >
                    {Array.from({ length: LEDS }, (_, j) => (
                      <span
                        key={j}
                        className="h-1.5 w-2 rounded-[1px] transition-opacity duration-100"
                        style={{
                          background: j > LEDS - 3 ? "#E60039" : j > LEDS - 5 ? "#F2C94C" : ch.accent,
                          opacity: 0.14,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { PROFILE, SOCIALS } from "@/data/portfolio";
import { LocalTime } from "@/components/LocalTime";

type Field = "name" | "email" | "message";
type Errors = Partial<Record<Field, string>>;

function validate(values: Record<Field, string>): Errors {
  const e: Errors = {};
  if (values.name.trim().length < 2) e.name = "Please add your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim()))
    e.email = "That email doesn\u2019t look right, e.g. you@example.com.";
  if (values.message.trim().length < 10)
    e.message = "A sentence or two is enough, but I need something to go on.";
  return e;
}

export function Outro() {
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [sent, setSent] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [liveError, setLiveError] = useState("");
  const liveTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const announcedFieldRef = useRef<Field | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    return () => {
      if (liveTimerRef.current !== null) window.clearTimeout(liveTimerRef.current);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const errors = validate(values);
  const show = (f: Field) => touched[f] && errors[f];

  const fieldLabel = (f: Field) =>
    f === "name" ? "Your name" : f === "email" ? "Your email" : "What are you working on?";

  function handleBlur(f: Field) {
    setTouched((prev) => ({ ...prev, [f]: true }));
    const err = validate(values)[f];
    if (liveTimerRef.current !== null) window.clearTimeout(liveTimerRef.current);
    if (err) {
      announcedFieldRef.current = f;
      setLiveError("");
      liveTimerRef.current = window.setTimeout(() => {
        setLiveError(`${fieldLabel(f)}: ${err}`);
      }, 500);
    } else if (announcedFieldRef.current === f) {
      announcedFieldRef.current = null;
      setLiveError("");
    }
  }

  function handleChange(f: Field, nextValue: string) {
    const nextValues = { ...values, [f]: nextValue };
    setValues(nextValues);
    if (announcedFieldRef.current === f && !validate(nextValues)[f]) {
      if (liveTimerRef.current !== null) window.clearTimeout(liveTimerRef.current);
      announcedFieldRef.current = null;
      setLiveError("");
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ name: true, email: true, message: true });
    if (liveTimerRef.current !== null) window.clearTimeout(liveTimerRef.current);
    setLiveError("");
    const first = (["name", "email", "message"] as Field[]).find((f) => errors[f]);
    if (first) {
      if (first === "name") nameRef.current?.focus();
      else if (first === "email") emailRef.current?.focus();
      else messageRef.current?.focus();
      return;
    }
    // No backend: hand the message to the visitor's own mail app, already filled in.
    const subject = `Hello from ${values.name.trim()}`;
    const body = `${values.message.trim()}\n\n${values.name.trim()}\n${values.email.trim()}`;
    window.location.assign(
      `mailto:${PROFILE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    );
    setSent(body);
  }

  async function copyMessage() {
    if (!sent) return;
    try {
      await navigator.clipboard.writeText(`To: ${PROFILE.email}\n\n${sent}`);
      setCopied(true);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  const input =
    "field mt-2 w-full rounded-lg border border-line bg-obsidian/60 px-3.5 py-3 text-[15px] text-bone placeholder:text-tape/70 transition-colors focus:border-bone/40 focus:outline-none";

  return (
    <section id="outro" aria-labelledby="outro-title" className="relative overflow-hidden">
      {/* Horizon glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%]">
        <div
          className="absolute bottom-[-35%] left-1/2 h-[480px] w-[1400px] max-w-[180vw] -translate-x-1/2 rounded-[50%] opacity-60 blur-[110px]"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(255,77,0,0.55), rgba(230,0,57,0.35) 40%, rgba(242,201,76,0.12) 65%, transparent 80%)",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-[1320px] px-5 pb-10 pt-24 sm:px-8 sm:pt-32">
        <div className="reveal grid gap-6 border-t border-line pt-6 md:grid-cols-12 md:gap-8">
          <p className="font-mono text-[12px] text-tape md:col-span-2">
            <span className="text-bone">06</span> · Outro
          </p>
          <h2
            id="outro-title"
            className="font-display text-[clamp(2.6rem,7vw,6rem)] font-extrabold leading-[0.92] tracking-[-0.04em] md:col-span-10"
          >
            Let&rsquo;s make
            <br />
            something together.
          </h2>
        </div>

        <div className="mt-14 grid gap-12 lg:grid-cols-12">
          <div className="reveal lg:col-span-4 lg:col-start-3">
            <p className="max-w-[38ch] text-[16px] leading-relaxed text-bone/80">
              I&rsquo;m open to startup technical leadership, AI and ML work,
              full-stack and Flutter builds, 3D prototypes, and anything
              musical.
            </p>

            <ul className="mt-8 border-t border-line">
              {SOCIALS.map((s) => (
                <li key={s.label} className="border-b border-line">
                  <a
                    href={s.href}
                    target={s.href.startsWith("mailto:") ? undefined : "_blank"}
                    rel={s.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                    className="group flex items-center justify-between gap-3 py-3.5"
                  >
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 text-[15px]">
                        {s.label}
                        {s.placeholder && (
                          <span className="rounded border border-ochre/40 px-1.5 font-mono text-[9.5px] text-ochre">
                            placeholder
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-[13px] text-tape">{s.handle}</span>
                    </span>
                    <span aria-hidden="true" className="text-tape transition-colors group-hover:text-bone">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="reveal lg:col-span-6">
            <div className="rounded-2xl border border-line bg-charcoal/80 p-6 backdrop-blur-md sm:p-8">
              {sent ? (
                <div role="status" className="py-4">
                  <p className="font-mono text-[11px] text-ochre">Message ready</p>
                  <h3 className="mt-2 font-display text-2xl font-bold">
                    Your email app should be open now.
                  </h3>
                  <p className="mt-3 max-w-[48ch] text-[15px] leading-relaxed text-bone/75">
                    Your message is filled in and addressed to me. Hit send there
                    and it&rsquo;s on its way. If nothing opened, copy it and
                    email it to <span className="text-bone">{PROFILE.email}</span>.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => void copyMessage()}
                      className="rounded-full bg-bone px-5 py-2.5 text-[14px] font-medium text-obsidian"
                    >
                      {copied ? "Copied" : "Copy message"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSent(null);
                        setCopied(false);
                      }}
                      className="rounded-full border border-line px-5 py-2.5 text-[14px] text-bone/80 hover:border-bone/40"
                    >
                      Edit message
                    </button>
                  </div>
                </div>
              ) : (
                <form noValidate onSubmit={submit} className="space-y-5">
                  <div aria-live="polite" className="sr-only">
                    {liveError}
                  </div>
                  {(["name", "email"] as const).map((f) => (
                    <div key={f}>
                      <label htmlFor={`c-${f}`} className="text-[13.5px] text-bone/85">
                        {f === "name" ? "Your name" : "Your email"}
                      </label>
                      <input
                        ref={f === "name" ? nameRef : emailRef}
                        id={`c-${f}`}
                        name={f}
                        type={f === "email" ? "email" : "text"}
                        autoComplete={f}
                        required
                        minLength={f === "name" ? 2 : undefined}
                        value={values[f]}
                        onChange={(e) => handleChange(f, e.target.value)}
                        onBlur={() => handleBlur(f)}
                        aria-invalid={show(f) ? "true" : "false"}
                        aria-describedby={show(f) ? `c-${f}-err` : undefined}
                        data-invalid={!!show(f)}
                        className={input}
                        placeholder={f === "name" ? "Jane Doe" : "you@example.com"}
                      />
                      {show(f) && (
                        <p id={`c-${f}-err`} className="mt-1.5 text-[13px] text-[#ff6b8a]">
                          {errors[f]}
                        </p>
                      )}
                    </div>
                  ))}

                  <div>
                    <label htmlFor="c-message" className="text-[13.5px] text-bone/85">
                      What are you working on?
                    </label>
                    <textarea
                      ref={messageRef}
                      id="c-message"
                      name="message"
                      rows={5}
                      required
                      minLength={10}
                      value={values.message}
                      onChange={(e) => handleChange("message", e.target.value)}
                      onBlur={() => handleBlur("message")}
                      aria-invalid={show("message") ? "true" : "false"}
                      aria-describedby={show("message") ? "c-message-err" : undefined}
                      data-invalid={!!show("message")}
                      className={`${input} resize-y`}
                      placeholder="A product, some research, a song..."
                    />
                    {show("message") && (
                      <p id="c-message-err" className="mt-1.5 text-[13px] text-[#ff6b8a]">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <p className="text-[12.5px] text-tape">Opens in your email app. Nothing is stored here.</p>
                    <button
                      type="submit"
                      className="rounded-full bg-[var(--accent)] px-6 py-3 text-[14px] font-semibold text-obsidian transition-[filter] hover:brightness-110"
                    >
                      Send message →
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        <footer className="mt-24 flex flex-col gap-3 border-t border-line/80 pt-6 font-mono text-[11.5px] text-tape sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Sk. Mahin Rahman — Engineered &amp; Composed in Dhaka.</p>
          <p>
            Dhaka · <LocalTime />
          </p>
          <a href="#overture" className="transition-colors hover:text-bone">
            Back to the start ↑
          </a>
        </footer>
      </div>
    </section>
  );
}

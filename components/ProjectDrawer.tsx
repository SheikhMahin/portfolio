"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Project } from "@/data/portfolio";
import { Cover } from "@/components/Cover";

// Side drawer built on <dialog>, so focus trapping and Esc come from the browser.
export function ProjectDrawer({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const pointerDownOnBackdropRef = useRef(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (project && !d.open) d.showModal();
    if (!project && d.open) d.close();
  }, [project]);

  const isOutsideDialog = (d: HTMLDialogElement, clientX: number, clientY: number) => {
    const rect = d.getBoundingClientRect();
    return (
      clientY < rect.top ||
      clientY > rect.bottom ||
      clientX < rect.left ||
      clientX > rect.right
    );
  };

  return (
    <dialog
      ref={ref}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={onClose}
      onPointerDown={(e) => {
        const d = e.currentTarget;
        pointerDownOnBackdropRef.current =
          e.target === d && isOutsideDialog(d, e.clientX, e.clientY);
      }}
      onClick={(e) => {
        const startedOnBackdrop = pointerDownOnBackdropRef.current;
        pointerDownOnBackdropRef.current = false;
        if ("closedBy" in HTMLDialogElement.prototype) return;
        const d = e.currentTarget;
        if (
          startedOnBackdrop &&
          e.target === d &&
          isOutsideDialog(d, e.clientX, e.clientY)
        ) {
          d.close();
        }
      }}
      aria-labelledby="drawer-title"
      className="drawer"
    >
      {project && (
        <div className="flex min-h-full flex-col">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-charcoal/95 px-6 py-3.5 backdrop-blur sm:px-8">
            <span className="font-mono text-[11px] text-tape">
              Track {project.number} · {project.length}
            </span>
            <button
              type="button"
              autoFocus
              onClick={() => ref.current?.close()}
              className="rounded-full border border-line px-3 py-1 text-[13px] text-bone/80 transition-colors hover:border-bone/40 hover:text-bone"
            >
              Close <span aria-hidden="true">✕</span>
            </button>
          </div>

          <div className="px-6 pb-12 pt-7 sm:px-8">
            <Cover project={project} className="aspect-[16/9]" />

            <p className="mt-7 font-mono text-[11px]" style={{ color: project.accent }}>
              {project.tag}
            </p>
            <h2 id="drawer-title" className="mt-2 font-display text-4xl font-bold tracking-[-0.03em]">
              {project.title}
            </h2>
            <p className="mt-4 text-[16px] leading-relaxed text-bone/85">{project.intro}</p>

            <dl className="mt-7 grid grid-cols-2 gap-4 border-y border-line py-5 text-[14px]">
              <div>
                <dt className="font-mono text-[11px] text-tape">Role</dt>
                <dd>{project.role}</dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] text-tape">Status</dt>
                <dd>{project.status}</dd>
              </div>
              <div className="col-span-2">
                <dt className="font-mono text-[11px] text-tape">Stack</dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {project.stack.map((s) => (
                    <span key={s} className="rounded-full border border-line px-2.5 py-0.5 text-[12.5px] text-bone/85">
                      {s}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>

            {[
              ["Problem", project.problem],
              ["Architecture", project.build],
              ["Key challenge", project.hardPart],
            ].map(([heading, paras]) => (
              <section key={heading as string} className="mt-8">
                <h3 className="font-display text-lg font-semibold">{heading as string}</h3>
                <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-bone/75">
                  {(paras as string[]).map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                </div>
              </section>
            ))}

            <section className="mt-8">
              <h3 className="font-display text-lg font-semibold">Links</h3>
              <ul className="mt-2 space-y-1.5 text-[15px]">
                {project.links.map((l) => (
                  <li key={l.label}>
                    {l.href ? (
                      <a href={l.href} target="_blank" rel="noreferrer" className="link">
                        {l.label} ↗
                      </a>
                    ) : (
                      <span className="text-bone/70">{l.label}</span>
                    )}
                    {l.note && <span className="text-tape"> ({l.note})</span>}
                  </li>
                ))}
              </ul>
            </section>

            <Link
              href={`/work/${project.slug}`}
              onClick={() => ref.current?.close()}
              className="mt-10 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-medium text-obsidian"
              style={{ backgroundColor: project.accent }}
            >
              Open the full page <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      )}
    </dialog>
  );
}

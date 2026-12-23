import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PROJECTS, getProject } from "@/data/portfolio";
import { TopBar } from "@/components/TopBar";
import { Cover } from "@/components/Cover";
import { AccentSetter } from "@/components/AccentSetter";

export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const project = getProject(slug);
  if (!project) return {};
  return { title: project.title, description: project.oneLiner };
}

export default async function ProjectPage(props: PageProps<"/work/[slug]">) {
  const { slug } = await props.params;
  const project = getProject(slug);
  if (!project) notFound();

  const index = PROJECTS.findIndex((p) => p.slug === project.slug);
  const next = PROJECTS[(index + 1) % PROJECTS.length];

  const parts: [string, string[]][] = [
    ["Problem", project.problem],
    ["Architecture", project.build],
    ["Key challenge", project.hardPart],
  ];

  return (
    <>
      <AccentSetter color={project.accent} />
      <TopBar />
      <main id="content" tabIndex={-1} className="relative z-10">
        <article className="mx-auto max-w-[1320px] px-5 pt-28 sm:px-8 sm:pt-36">
          <Link href="/#side-a" className="group inline-flex items-center gap-2 font-mono text-[12px] text-tape hover:text-bone">
            <span aria-hidden="true" className="transition-transform group-hover:-translate-x-1">←</span>
            Back to side A
          </Link>

          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="font-mono text-[12px]" style={{ color: project.accent }}>
                Track {project.number} · {project.length} · {project.tag}
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.8rem,8vw,6.5rem)] font-extrabold leading-[0.9] tracking-[-0.045em]">
                {project.title}
              </h1>
              <p className="mt-6 max-w-[48ch] text-[18px] leading-relaxed text-bone/85">{project.intro}</p>
            </div>
            <Cover project={project} className="aspect-square w-full max-w-md lg:col-span-5 lg:justify-self-end" />
          </div>

          <dl className="mt-14 grid grid-cols-2 gap-6 border-y border-line py-6 text-[14.5px] md:grid-cols-4">
            <div>
              <dt className="font-mono text-[11px] text-tape">Role</dt>
              <dd className="mt-1">{project.role}</dd>
            </div>
            <div>
              <dt className="font-mono text-[11px] text-tape">Status</dt>
              <dd className="mt-1">{project.status}</dd>
            </div>
            <div className="col-span-2">
              <dt className="font-mono text-[11px] text-tape">Stack</dt>
              <dd className="mt-1">{project.stack.join(", ")}</dd>
            </div>
          </dl>

          <div className="mt-16 space-y-14 sm:mt-24">
            {parts.map(([heading, paras]) => (
              <section key={heading} className="reveal grid gap-4 md:grid-cols-12 md:gap-8">
                <h2 className="font-display text-2xl font-bold md:col-span-3 md:col-start-2">{heading}</h2>
                <div className="max-w-[62ch] space-y-5 text-[17px] leading-[1.75] text-bone/80 md:col-span-7">
                  {paras.map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                </div>
              </section>
            ))}
            <section className="reveal grid gap-4 md:grid-cols-12 md:gap-8">
              <h2 className="font-display text-2xl font-bold md:col-span-3 md:col-start-2">Links</h2>
              <ul className="space-y-2 text-[17px] md:col-span-7">
                {project.links.map((l) => (
                  <li key={l.label}>
                    {l.href ? (
                      <a href={l.href} target="_blank" rel="noreferrer" className="link">{l.label} ↗</a>
                    ) : (
                      <span className="text-bone/70">{l.label}</span>
                    )}
                    {l.note && <span className="text-tape"> ({l.note})</span>}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </article>

        <nav aria-label="Next track" className="mx-auto mt-24 max-w-[1320px] px-5 pb-16 sm:px-8">
          <Link href={`/work/${next.slug}`} className="group grid items-center gap-6 border-t border-line pt-8 sm:grid-cols-[1fr_auto]">
            <span>
              <span className="font-mono text-[12px] text-tape">Next track · {next.number}</span>
              <span className="mt-2 block font-display text-[clamp(2.2rem,5.5vw,4.2rem)] font-extrabold leading-none tracking-[-0.04em] transition-colors group-hover:text-[var(--next)]" style={{ ["--next" as string]: next.accent }}>
                {next.title} <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-2">→</span>
              </span>
            </span>
            <Cover project={next} className="hidden aspect-square w-40 sm:block" />
          </Link>
          <p className="mt-16 font-mono text-[11.5px] text-tape">© 2026 Sk. Mahin Rahman — Engineered &amp; Composed in Dhaka.</p>
        </nav>
      </main>
    </>
  );
}

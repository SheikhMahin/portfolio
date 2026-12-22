import { CREDITS, PROFILE } from "@/data/portfolio";
import { SectionHead } from "@/components/SectionHead";

export function LinerNotes() {
  return (
    <section id="liner-notes" aria-labelledby="liner-title" className="relative mx-auto max-w-[1320px] px-5 py-24 sm:px-8 sm:py-32">
      <SectionHead id="liner-title" number="05" kicker="Liner notes" title="About me" />

      <div className="mt-12 grid gap-14 lg:mt-16 lg:grid-cols-12 lg:gap-12">
        <div className="reveal lg:col-span-7 lg:col-start-3">
          <p className="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-[1.25] tracking-[-0.015em]">
            I want the things I build to feel right in someone&rsquo;s hands, not
            just work. Most of that I learned from music.
          </p>

          <div className="mt-8 max-w-[62ch] space-y-5 text-[16.5px] leading-[1.75] text-bone/80 sm:columns-2 sm:gap-10 sm:space-y-0 [&>p]:mb-5 [&>p]:break-inside-avoid">
            <p>
              I&rsquo;m a CSE undergraduate at AIUB, majoring in AI and machine
              learning with a minor in software engineering. I also run Theta,
              an AI-first software startup and research initiative here in
              Dhaka.
            </p>
            <p>
              Through Theta and First Try I lead the tech side of GETIT. On my
              own I build Flutter apps, test local language models against what
              people expect of them, and work on a 3D game in Unity and Blender.
            </p>
            <p>
              I sequence a project the way I&rsquo;d sequence an album: what
              comes first, where it should breathe, and what to cut because it
              doesn&rsquo;t earn its place.
            </p>
            <p>
              If any of that sounds like what you need, there&rsquo;s a form
              at the bottom of the page.
            </p>
          </div>
        </div>

        <aside className="reveal lg:col-span-3 lg:col-start-10">
          <h3 className="font-mono text-[11px] text-tape">Credits</h3>
          <ul className="mt-3 border-t border-line">
            {CREDITS.map((c) => (
              <li key={c.role} className="border-b border-line py-3.5">
                <p className="text-[14.5px]">{c.role}</p>
                <p className="text-[13.5px] text-ochre">{c.where}</p>
                <p className="mt-0.5 text-[12.5px] leading-snug text-tape">{c.detail}</p>
              </li>
            ))}
          </ul>

          <p className="mt-6 font-mono text-[10.5px] leading-relaxed text-tape">
            Written, engineered and produced by {PROFILE.name}. Recorded in Dhaka.
          </p>

          <a
            href={PROFILE.resume}
            download="Sk-Mahin-Rahman-Resume.pdf"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-bone px-5 py-2.5 text-[14px] font-medium text-obsidian transition-colors hover:bg-ochre"
          >
            Download résumé (PDF) <span aria-hidden="true">↓</span>
          </a>
        </aside>
      </div>
    </section>
  );
}

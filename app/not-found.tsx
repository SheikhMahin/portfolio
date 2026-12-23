import Link from "next/link";
import { TopBar } from "@/components/TopBar";

export default function NotFound() {
  return (
    <>
      <TopBar />
      <main id="content" tabIndex={-1} className="relative z-10 mx-auto max-w-[1320px] px-5 py-40 sm:px-8">
        <p className="font-mono text-[12px] text-tape">Track 404 · 0:00</p>
        <h1 className="mt-4 max-w-[16ch] font-display text-[clamp(2.4rem,6vw,4.5rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">
          This track isn&rsquo;t on the record.
        </h1>
        <Link href="/" className="link mt-10 inline-block text-lg">
          Back to side A
        </Link>
      </main>
    </>
  );
}

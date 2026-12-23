import { TopBar } from "@/components/TopBar";
import { Hero } from "@/components/Hero";
import { SideA } from "@/components/SideA";
import { SignalChain } from "@/components/SignalChain";
import { SideB } from "@/components/SideB";
import { LinerNotes } from "@/components/LinerNotes";
import { Outro } from "@/components/Outro";
import { NowPlaying } from "@/components/NowPlaying";

export default function HomePage() {
  return (
    <>
      <TopBar />
      <main id="content" tabIndex={-1} className="relative z-10">
        <Hero />
        <SideA />
        <SignalChain />
        <SideB />
        <LinerNotes />
        <Outro />
      </main>
      <NowPlaying />
    </>
  );
}

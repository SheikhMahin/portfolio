"use client";

import { MotionConfig } from "framer-motion";
import { AudioContextProvider } from "@/components/AudioProvider";
import { SpaceFlight } from "@/components/SpaceFlight";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AudioContextProvider>
        <SpaceFlight />
        {children}
      </AudioContextProvider>
    </MotionConfig>
  );
}

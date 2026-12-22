"use client";

import { useEffect } from "react";

export function AccentSetter({ color }: { color: string }) {
  useEffect(() => {
    document.documentElement.style.setProperty("--accent", color);
  }, [color]);
  return null;
}

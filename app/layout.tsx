import type { Metadata, Viewport } from "next";
import { Syne, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-syne",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-jakarta",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Sk. Mahin Rahman · engineer, builder, musician",
    template: "%s · Mahin Rahman",
  },
  description:
    "Full-stack and mobile engineer in Dhaka. Founder of Theta, co-founder of GETIT. Builds with local AI, makes a 3D game, writes songs.",
  openGraph: {
    title: "Sk. Mahin Rahman",
    description:
      "AI systems, full-stack products and 3D worlds, made by someone who also writes songs.",
    type: "website",
    locale: "en_US",
  },
};

export const viewport: Viewport = {
  themeColor: "#08080A",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${syne.variable} ${jakarta.variable} ${mono.variable}`}
    >
      <body>
        <a href="#content" className="skip-link">
          Skip to content
        </a>
        <Providers>{children}</Providers>
        <div aria-hidden="true" className="grain" />
      </body>
    </html>
  );
}

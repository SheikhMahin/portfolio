// All the words on the site live here. Edit copy in this file, not in components.

export const PROFILE = {
  name: "Sk. Mahin Rahman",
  city: "Dhaka",
  timeZone: "Asia/Dhaka",
  // TODO: placeholder address carried over from the old site. Replace before publishing.
  email: "hello@mahinrahman.dev",
  resume: "/resume.pdf",
};

export const SPECTRUM = {
  vermilion: "#FF4D00",
  ochre: "#F2C94C",
  cyan: "#00D1FF",
  crimson: "#E60039",
  violet: "#9B51E0",
} as const;

export interface Chapter {
  id: string;
  number: string;
  title: string;
  accent: string;
}

// The site is sequenced like a record. These names show in the now-playing bar.
export const CHAPTERS: Chapter[] = [
  { id: "overture", number: "01", title: "Overture", accent: SPECTRUM.vermilion },
  { id: "side-a", number: "02", title: "Side A: Shipped work", accent: SPECTRUM.vermilion },
  { id: "signal-chain", number: "03", title: "The Lab: Stack & AI", accent: SPECTRUM.cyan },
  { id: "side-b", number: "04", title: "Side B: Studio & sound", accent: SPECTRUM.violet },
  { id: "liner-notes", number: "05", title: "Liner notes", accent: SPECTRUM.ochre },
  { id: "outro", number: "06", title: "Outro / Contact", accent: SPECTRUM.crimson },
];

export type ProjectStatus = "Live" | "In progress" | "Research";

export interface Project {
  slug: string;
  number: string;
  title: string;
  domain?: string;
  accent: string;
  length: string;
  oneLiner: string;
  role: string;
  tag: string;
  status: ProjectStatus;
  stack: string[];
  motif: "grid" | "ledger" | "ridge" | "mark" | "wave";
  chime: [number, number, number];
  intro: string;
  problem: string[];
  build: string[];
  hardPart: string[];
  links: { label: string; href?: string; note?: string }[];
}

export const PROJECTS: Project[] = [
  {
    slug: "getit",
    number: "01",
    title: "GETIT",
    domain: "getitbd.com",
    accent: SPECTRUM.vermilion,
    length: "4:12",
    oneLiner: "Wholesale sourcing for resellers, with search by photo.",
    role: "Co-founder, CSO & tech lead",
    tag: "E-commerce & visual search",
    status: "Live",
    stack: ["PHP", "MySQL", "JavaScript", "Tailwind CSS", "Custom admin"],
    motif: "grid",
    chime: [293.66, 369.99, 440.0],
    intro:
      "Most resellers in Bangladesh find products as screenshots: a photo in a Facebook group, a forwarded image on WhatsApp. GETIT lets them upload that picture, find the matching wholesale listing, and order it in one place. I co-founded it under First Try and look after all of the engineering.",
    problem: [
      "Before GETIT, buying from a cross-border supplier meant asking around, waiting for someone to dig through a catalogue, and confirming price and stock over chat. Every order was checked by hand, which was slow and easy to get wrong.",
    ],
    build: [
      "The core is plain PHP and MySQL. That suited the lean hosting we started on, and anyone on the team can still read it. The storefront uses Tailwind and a small amount of JavaScript.",
      "Image search is what makes it different: upload a screenshot, get back the closest catalogue items. Behind the shop there\u2019s a separate admin app (admin.getitbd.com) where the ops team adds products, sets supplier prices and minimum order quantities, and moves orders through fulfilment.",
    ],
    hardPart: [
      "Keeping search quick on modest servers while pricing rules, supplier lead times and order statuses stay correct on both the customer and admin side. A wrong price on a wholesale order is expensive, so a lot of the work went into making that data boring and reliable.",
    ],
    links: [
      { label: "getitbd.com", href: "https://getitbd.com" },
      { label: "admin.getitbd.com", note: "internal, not public" },
    ],
  },
  {
    slug: "bachelor-edge",
    number: "02",
    title: "Bachelor Edge",
    accent: SPECTRUM.cyan,
    length: "3:48",
    oneLiner: "A Flutter app that keeps the accounts for a shared flat.",
    role: "Creator & mobile engineer",
    tag: "Flutter, fintech, shared living",
    status: "In progress",
    stack: ["Flutter", "Dart", "SMS parsing"],
    motif: "ledger",
    chime: [329.63, 415.3, 493.88],
    intro:
      "If you\u2019ve shared a bachelor flat in Dhaka you know the notebook: who ate how many meals, who went to the bazar, who still owes for electricity. I got tired of the end-of-month arguments and wrote an app for it.",
    problem: [
      "Shared flats run on handwritten khata ledgers and messy group chats. Meal rates, utility bills and grocery runs get reconciled by hand once a month, and that\u2019s where the disputes and missed payments come from.",
    ],
    build: [
      "Everyone logs their meals in a couple of taps. At the end of the month the app works out the meal rate and what each person owes or is owed. Utility bills split automatically, and whoever\u2019s turn it is for the bazar gets a reminder.",
      "Most payments here go through mobile banking, and each one sends an SMS. The app reads those messages and turns them into ledger entries, so nobody types amounts in by hand.",
    ],
    hardPart: [
      "Every provider formats its messages differently and changes them without warning. I ended up with small, strict parsers, one per format, that refuse anything they don\u2019t recognise instead of guessing. Logging a meal also had to work offline and stay fast.",
    ],
    links: [{ label: "GitHub", href: "https://github.com/SheikhMahin" }],
  },
  {
    slug: "whispering-ridge",
    number: "03",
    title: "Whispering Ridge",
    accent: SPECTRUM.violet,
    length: "5:06",
    oneLiner: "An open-world heist game I\u2019m building on my own.",
    role: "Solo game & 3D developer",
    tag: "3D open-world action-adventure",
    status: "In progress",
    stack: ["Unity 6.3 LTS", "Blender", "Three.js", "WebGL", "ComfyUI, TRELLIS.2, Hunyuan3D"],
    motif: "ridge",
    chime: [246.94, 369.99, 440.0],
    intro:
      "A night-time heist game set in a misty valley. It\u2019s what I work on when nobody is paying me, so it moves slowly, but it\u2019s also where I\u2019ve learned the most about 3D.",
    problem: [
      "One person can\u2019t hand-model every prop an open world needs, light it, and still have time to make the game playable. Something had to give, and I didn\u2019t want it to be the atmosphere.",
    ],
    build: [
      "Gameplay runs in Unity 6.3 LTS. The main buildings and the terrain blockout are modelled by hand in Blender. For the long tail of small props I use a ComfyUI pipeline with TRELLIS.2 and Hunyuan3D to get rough meshes, then retopologise and UV them myself.",
      "Before committing to a look in Unity, I often build a quick Three.js version of the scene to test lighting and mood in the browser.",
    ],
    hardPart: [
      "Making AI-drafted props sit next to hand-made ones without looking out of place. That comes down to strict polygon budgets, one shared set of PBR materials, and lighting the valley as one scene instead of asset by asset.",
    ],
    links: [{ label: "Dev notes on GitHub", href: "https://github.com/SheikhMahin" }],
  },
  {
    slug: "auravianlife",
    number: "04",
    title: "AuravianLife",
    domain: "auravianlife.com",
    accent: SPECTRUM.ochre,
    length: "3:24",
    oneLiner: "My streetwear and sneaker label, and the shop that sells it.",
    role: "Founder & brand lead",
    tag: "Streetwear & sneaker store",
    status: "Live",
    stack: ["Web storefront", "Brand design", "Courier integration"],
    motif: "mark",
    chime: [261.63, 329.63, 392.0],
    intro:
      "A lot of local sneaker sellers run entirely through DMs. No size guide, no tracking, no real brand. AuravianLife is my go at doing it properly.",
    problem: [
      "Buying a pair from a DM-only seller means guessing your size, paying up front and hoping it ships. There\u2019s no identity to trust and no way to follow your order.",
    ],
    build: [
      "I set the visual direction (type, colour, how drops are photographed) and built a storefront around phones, since that\u2019s where nearly every order comes from. Orders go straight to a local courier, and tracking is part of the flow.",
    ],
    hardPart: [
      "The brand wants big images and a slow, gallery feel. Checkout wants to be fast. Most of the design work was deciding where each one gets to win, and keeping stock counts right when a drop sells quickly.",
    ],
    links: [{ label: "auravianlife.com", href: "https://auravianlife.com" }],
  },
  {
    slug: "amusix-research",
    number: "05",
    title: "aMusix & GenAI research",
    accent: SPECTRUM.crimson,
    length: "4:41",
    oneLiner: "Local language models, music experiments, and a study on how we misread AI.",
    role: "Researcher & builder",
    tag: "Music tech & probabilistic AI",
    status: "Research",
    stack: ["Gemma 4 / Ollama", "Python", "SPSS", "Agent workflows"],
    motif: "wave",
    chime: [220.0, 261.63, 329.63],
    intro:
      "Working title for the paper: \u201CPerceived Intelligence vs. Probabilistic Reality.\u201D When a model answers fluently, how much understanding do people assume is behind it, and how far off are they?",
    problem: [
      "Generative models are now part of creative and analytical work, and people routinely take a fluent answer as proof of understanding. Most of that use also runs through cloud APIs that nobody can look inside.",
    ],
    build: [
      "I designed a survey and a set of tasks, collected responses, and analysed them in SPSS. Alongside that I ran the same tasks on open-weight models (Gemma through Ollama) on ordinary consumer hardware, so the comparison is with models people can actually run.",
      "The local setup also became aMusix, where I try Python agent workflows on music. Everything runs on my own machine with no cloud API in the loop.",
    ],
    hardPart: [
      "Writing survey questions that don\u2019t lead people, and getting repeatable numbers out of models that are random by design, all within the limits of a normal laptop.",
    ],
    links: [{ label: "Research & code on GitHub", href: "https://github.com/SheikhMahin" }],
  },
];

export interface Channel {
  number: string;
  title: string;
  accent: string;
  flow: string[];
  modules: { name: string; note: string }[];
  level: number;
}

export const CHANNELS: Channel[] = [
  {
    number: "01",
    title: "Full-stack & mobile",
    accent: SPECTRUM.vermilion,
    flow: ["Interface", "API & auth", "Database", "Production"],
    modules: [
      { name: "Next.js", note: "App Router, server rendering" },
      { name: "React", note: "Component systems" },
      { name: "Flutter", note: "Cross-platform apps" },
      { name: "Dart", note: "Typed mobile core" },
      { name: "Tailwind CSS", note: "Design systems" },
      { name: "PHP", note: "Commerce backends" },
      { name: "MySQL", note: "Schemas & queries" },
      { name: "TypeScript", note: "Types end to end" },
    ],
    level: 0.82,
  },
  {
    number: "02",
    title: "AI, ML & agents",
    accent: SPECTRUM.cyan,
    flow: ["Prompt / data", "Local or API model", "Evaluation", "Agent flow"],
    modules: [
      { name: "Ollama, Gemma", note: "Private, on-device inference" },
      { name: "OpenRouter", note: "Multi-model agent pipelines" },
      { name: "Python", note: "Tooling & automation" },
      { name: "Statistical modelling", note: "SPSS, empirical work" },
    ],
    level: 0.74,
  },
  {
    number: "03",
    title: "3D & interactive",
    accent: SPECTRUM.violet,
    flow: ["Blender / AI 3D", "Topology & PBR", "Unity / WebGL", "60 fps"],
    modules: [
      { name: "Three.js", note: "Browser 3D, shaders" },
      { name: "WebGL", note: "GPU graphics" },
      { name: "Unity 6.3 LTS", note: "Open-world systems" },
      { name: "Blender", note: "Environments, hero assets" },
      { name: "C++ / OpenGL", note: "Low-level pipeline" },
      { name: "ComfyUI 3D", note: "TRELLIS.2, Hunyuan3D" },
    ],
    level: 0.7,
  },
  {
    number: "04",
    title: "Sound & cinema",
    accent: SPECTRUM.ochre,
    flow: ["Guitar & voice", "DAW", "Mix & grade", "Release"],
    modules: [
      { name: "Acoustic guitar", note: "Rhythm & fingerpicking" },
      { name: "Vocals", note: "English & Bengali" },
      { name: "FL Studio", note: "Arrangement, synths" },
      { name: "Audacity", note: "Cleanup & editing" },
      { name: "CapCut", note: "Cutting to rhythm" },
      { name: "AI video", note: "Concept frames, mood" },
    ],
    level: 0.78,
  },
];

// Song slots. Put an mp3 in /public/audio and set `src` to make a slot playable.
export interface Demo {
  side: string;
  title: string;
  note: string;
  src?: string;
}

export const DEMOS: Demo[] = [
  { side: "B1", title: "Untitled demo", note: "Acoustic guitar & voice" },
  { side: "B2", title: "Untitled demo", note: "Alt-rock sketch, FL Studio" },
  { side: "B3", title: "Untitled demo", note: "Ambient pads" },
];

export const INFLUENCES = [
  "Radiohead, In Rainbows",
  "Radiohead, Kid A",
  "Atmospheric rock",
  "Dark R&B",
  "Bengali & English indie",
  "Tape warmth",
  "Film sound design",
];

export const CREDITS = [
  { role: "Founder", where: "Theta", detail: "AI-first software startup and research initiative" },
  { role: "Co-founder, CSO & tech lead", where: "First Try (GETIT)", detail: "Cross-border wholesale and visual search" },
  { role: "B.Sc. CSE, AI/ML major", where: "AIUB", detail: "Minor in software engineering" },
  { role: "Full-stack & Flutter developer", where: "Independent", detail: "Web, mobile, local LLM tools, WebGL" },
];

export interface Social {
  label: string;
  handle: string;
  href: string;
  placeholder: boolean;
}

export const SOCIALS: Social[] = [
  { label: "GitHub", handle: "SheikhMahin", href: "https://github.com/SheikhMahin", placeholder: false },
  // TODO: confirm the three below. They were placeholders in the brief.
  { label: "LinkedIn", handle: "sk-mahin-rahman", href: "https://linkedin.com/in/sk-mahin-rahman", placeholder: true },
  { label: "Email", handle: PROFILE.email, href: `mailto:${PROFILE.email}`, placeholder: true },
  { label: "SYRO Labs", handle: "@syrolabs on YouTube", href: "https://youtube.com/@syrolabs", placeholder: true },
];

export function getProject(slug: string) {
  return PROJECTS.find((p) => p.slug === slug);
}

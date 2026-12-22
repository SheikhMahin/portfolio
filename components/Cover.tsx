import type { Project } from "@/data/portfolio";

// Flat, poster-style covers. One simple motif per project, drawn in SVG.
export function Cover({
  project,
  className = "",
}: {
  project: Project;
  className?: string;
}) {
  const bg = project.accent;
  const ink = "#08080A";
  const motif = project.motif;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ backgroundColor: bg, color: ink }}
    >
      <svg
        viewBox="0 0 400 300"
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {motif === "grid" && <Grid ink={ink} />}
        {motif === "ledger" && <Ledger ink={ink} />}
        {motif === "ridge" && <Ridge ink={ink} />}
        {motif === "mark" && <Mark ink={ink} />}
        {motif === "wave" && <Wave ink={ink} />}
      </svg>
      <span className="absolute bottom-3 left-4 font-mono text-[11px] opacity-75">
        {project.number} · {project.title}
      </span>
      <span className="absolute right-4 top-3 font-mono text-[11px] opacity-75">
        {project.length}
      </span>
    </div>
  );
}

function Grid({ ink }: { ink: string }) {
  // A catalogue of squares, one of them found.
  const cells = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      cells.push(
        <rect
          key={`${r}-${c}`}
          x={62 + c * 48}
          y={58 + r * 48}
          width="34"
          height="34"
          fill="none"
          stroke={ink}
          strokeOpacity={0.45}
          strokeWidth="1.2"
        />
      );
    }
  }
  return (
    <g>
      {cells}
      <rect x={62 + 3 * 48} y={58 + 48} width="34" height="34" fill={ink} />
      <circle
        cx={62 + 3 * 48 + 17}
        cy={58 + 48 + 17}
        r="34"
        fill="none"
        stroke={ink}
        strokeWidth="2"
      />
      <line
        x1={62 + 3 * 48 + 41}
        y1={58 + 48 + 41}
        x2={62 + 3 * 48 + 66}
        y2={58 + 48 + 66}
        stroke={ink}
        strokeWidth="5"
        strokeLinecap="round"
      />
    </g>
  );
}

function Ledger({ ink }: { ink: string }) {
  const rows = [0.72, 0.4, 0.86, 0.55, 0.3, 0.64, 0.48];
  return (
    <g>
      <rect x="110" y="34" width="180" height="232" fill={ink} fillOpacity="0.1" />
      {rows.map((w, i) => (
        <g key={i}>
          <line
            x1="128"
            x2={128 + 100 * w}
            y1={70 + i * 26}
            y2={70 + i * 26}
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          <line
            x1="250"
            x2="272"
            y1={70 + i * 26}
            y2={70 + i * 26}
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
            strokeOpacity="0.5"
          />
        </g>
      ))}
      <line x1="128" x2="272" y1="248" y2="248" stroke={ink} strokeWidth="1.2" />
      {/* Torn bottom edge */}
      <path
        d="M110 266 l10 -6 l10 6 l10 -6 l10 6 l10 -6 l10 6 l10 -6 l10 6 l10 -6 l10 6 l10 -6 l10 6 l10 -6 l10 6 l10 -6 l10 6 l10 -6 l10 6"
        fill="none"
        stroke={ink}
        strokeOpacity="0.4"
      />
    </g>
  );
}

function Ridge({ ink }: { ink: string }) {
  const layers = [
    "M0 210 C60 170 90 190 140 150 S230 120 270 160 S350 140 400 170 V300 H0Z",
    "M0 235 C50 215 100 225 150 195 S250 180 300 205 S370 200 400 210 V300 H0Z",
    "M0 260 C70 245 120 255 180 238 S300 235 340 248 S390 245 400 250 V300 H0Z",
  ];
  return (
    <g>
      <circle cx="300" cy="80" r="26" fill={ink} fillOpacity="0.9" />
      {layers.map((d, i) => (
        <path key={i} d={d} fill={ink} fillOpacity={0.12 + i * 0.16} />
      ))}
      {/* A single lit window */}
      <rect x="186" y="214" width="4" height="6" fill="#F2C94C" />
    </g>
  );
}

function Mark({ ink }: { ink: string }) {
  return (
    <g>
      <text
        x="200"
        y="212"
        textAnchor="middle"
        fontFamily="var(--font-syne), sans-serif"
        fontWeight="800"
        fontSize="210"
        fill={ink}
      >
        A
      </text>
      <line x1="70" x2="330" y1="240" y2="240" stroke={ink} strokeWidth="1.2" />
      <text
        x="200"
        y="262"
        textAnchor="middle"
        fontFamily="var(--font-jetbrains), monospace"
        fontSize="11"
        letterSpacing="4"
        fill={ink}
      >
        AURAVIAN · DHAKA
      </text>
    </g>
  );
}

function Wave({ ink }: { ink: string }) {
  const bars = Array.from({ length: 46 }, (_, i) => {
    const t = i / 45;
    const h =
      12 +
      Math.abs(Math.sin(i * 0.55) * 46 + Math.sin(i * 1.7) * 18) *
        (0.4 + Math.sin(t * Math.PI) * 0.8);
    return { x: 40 + i * 7, h: Math.round(h) };
  });
  return (
    <g>
      {bars.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={150 - b.h / 2}
          width="3"
          height={b.h}
          rx="1.5"
          fill={ink}
          fillOpacity={i % 9 === 4 ? 1 : 0.6}
        />
      ))}
    </g>
  );
}

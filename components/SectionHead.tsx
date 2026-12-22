// Quiet, consistent section heading: track number in the margin, title, optional note on the right.
export function SectionHead({
  id,
  number,
  kicker,
  title,
  note,
}: {
  id: string;
  number: string;
  kicker: string;
  title: React.ReactNode;
  note?: React.ReactNode;
}) {
  return (
    <div className="reveal grid gap-6 border-t border-line pt-6 md:grid-cols-12 md:gap-8">
      <p className="font-mono text-[12px] text-tape md:col-span-2">
        <span className="text-bone">{number}</span> · {kicker}
      </p>
      <h2
        id={id}
        className="font-display text-[clamp(2rem,4.6vw,3.6rem)] font-bold leading-[1] tracking-[-0.03em] md:col-span-6"
      >
        {title}
      </h2>
      {note && (
        <div className="max-w-[40ch] text-[15px] leading-relaxed text-tape md:col-span-4 md:pt-2">
          {note}
        </div>
      )}
    </div>
  );
}

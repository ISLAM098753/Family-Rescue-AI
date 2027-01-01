import type { ReactNode } from "react";

export function SectionHead({
  n,
  en,
  ar,
  lead,
}: {
  n: string;
  en: string;
  ar: string;
  lead?: ReactNode;
}) {
  return (
    <header className="rule-b pb-6">
      <div className="flex items-baseline gap-4">
        <span className="font-mono text-xs tabular-nums text-signal">§ {n}</span>
        <span className="marker">{en}</span>
      </div>
      <h2 className="mt-3 text-[1.7rem] leading-tight md:text-[2.4rem]">{ar}</h2>
      {lead ? (
        <p className="mt-4 max-w-3xl text-[0.98rem] leading-8 text-ink-2 md:text-[1.05rem]">
          {lead}
        </p>
      ) : null}
    </header>
  );
}

const TONES = {
  done: "border-navy/35 text-navy bg-navy/8",
  partial: "border-warm/45 text-ink-2 bg-warm/12",
  missing: "border-signal/40 text-signal bg-signal/8",
  neutral: "border-ink/20 text-ink-2 bg-ink/5",
} as const;

export function Chip({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[0.65rem] tracking-wide ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function Stat({
  value,
  label,
  tone = "ink",
}: {
  value: ReactNode;
  label: string;
  tone?: "ink" | "signal" | "navy";
}) {
  const color = tone === "signal" ? "text-signal" : tone === "navy" ? "text-navy" : "text-ink";
  return (
    <div className="rule-t pt-3">
      <div className={`font-display text-[2rem] leading-none tabular-nums md:text-[2.6rem] ${color}`}>
        {value}
      </div>
      <div className="marker mt-2 text-[0.6rem]">{label}</div>
    </div>
  );
}

export function Callout({
  tone = "signal",
  title,
  children,
}: {
  tone?: "signal" | "navy";
  title: string;
  children: ReactNode;
}) {
  const bar = tone === "signal" ? "bg-signal" : "bg-navy";
  return (
    <aside className="sheet flex gap-4 p-5">
      <span className={`w-1 shrink-0 ${bar}`} aria-hidden />
      <div>
        <p className={`marker ${tone === "signal" ? "text-signal" : "text-navy"}`}>{title}</p>
        <div className="mt-2 text-[0.92rem] leading-7 text-ink-2">{children}</div>
      </div>
    </aside>
  );
}

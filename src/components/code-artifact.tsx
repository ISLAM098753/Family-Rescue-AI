"use client";

import { useState } from "react";

export type ArtifactView = {
  slug: string;
  title: string;
  kind: string;
  path: string;
  language: string;
  code: string;
  notes: string;
};

export function CodeArtifacts({ items }: { items: ArtifactView[] }) {
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const current = items[active];

  if (!current) return null;

  const lines = current.code.split("\n");

  async function copy() {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="sheet">
      <div className="scroll-x flex overflow-x-auto border-b border-ink/15">
        {items.map((item, i) => (
          <button
            key={item.slug}
            onClick={() => setActive(i)}
            className={`shrink-0 border-e border-ink/10 px-4 py-3 text-right transition-colors ${
              i === active ? "bg-ink text-paper" : "hover:bg-ink/6"
            }`}
          >
            <span
              className={`block font-mono text-[0.6rem] tracking-widest ${
                i === active ? "text-signal-l" : "text-warm"
              }`}
            >
              {item.kind}
            </span>
            <span className="mt-1 block whitespace-nowrap text-[0.85rem]">{item.title}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 bg-paper-2/60 px-4 py-2.5">
        <code className="break-all font-mono text-[0.7rem] text-navy" dir="ltr">
          {current.path}
        </code>
        <button
          onClick={copy}
          className="border border-ink/25 px-3 py-1 font-mono text-[0.65rem] tracking-widest transition-colors hover:bg-ink hover:text-paper"
        >
          {copied ? "COPIED ✓" : "COPY"}
        </button>
      </div>

      <pre
        dir="ltr"
        className="scroll-x max-h-[30rem] overflow-auto bg-[#14110e] px-0 py-4 text-[0.74rem] leading-6 text-[#e6e0d4]"
      >
        <code className="block min-w-max">
          {lines.map((line, i) => (
            <span key={i} className="flex">
              <span className="sticky start-0 w-12 shrink-0 select-none bg-[#14110e] pe-3 text-end text-[#9a9184] tabular-nums">
                {i + 1}
              </span>
              <span className="whitespace-pre pe-6 ps-1">
                {line === "" ? " " : line}
              </span>
            </span>
          ))}
        </code>
      </pre>

      <div className="border-t border-ink/15 px-4 py-3">
        <p className="marker">NOTE</p>
        <p className="mt-1.5 text-[0.85rem] leading-7 text-ink-2">{current.notes}</p>
      </div>
    </div>
  );
}

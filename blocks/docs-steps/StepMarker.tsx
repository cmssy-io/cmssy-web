"use client";
import { Check } from "lucide-react";
import { useState } from "react";

export function StepMarker({ title, number }: { title: string; number?: number }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-pressed={done} aria-label={title} title={title}
      onClick={() => setDone(v => !v)}
      className="relative grid size-9 place-items-center rounded-full border border-primary/30 bg-primary/5 font-mono text-sm font-semibold text-primary transition-colors hover:border-primary aria-pressed:border-elektryk aria-pressed:bg-elektryk aria-pressed:text-ink">
      {done ? <Check size={18} aria-hidden/> : number ?? <span className="size-2 rounded-full bg-primary"/>}
    </button>
  );
}

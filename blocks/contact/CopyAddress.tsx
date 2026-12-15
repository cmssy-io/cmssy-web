"use client";

import { Check, Copy, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "./letter.module.css";

export interface CopyLabels {
  copy?: string;
  copied?: string;
  failed?: string;
}

export function CopyAddress({ email, labels }: { email: string; labels: CopyLabels }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setResult("copied");
    } catch {
      setResult("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setResult(null), 2400);
  }

  if (!labels.copy || !labels.copied || !labels.failed) return null;
  const Icon = result === "copied" ? Check : result === "failed" ? X : Copy;
  return (
    <button type="button" className={styles.copy} onClick={copy}
      aria-label={`${labels.copy} ${email}`}>
      <Icon aria-hidden="true" size={17} />
      <span role="status">{result ? labels[result] : ""}</span>
      {!result && <span aria-hidden="true">{labels.copy}</span>}
    </button>
  );
}

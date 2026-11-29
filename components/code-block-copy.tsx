"use client";

import { useEffect, useState } from "react";
import { CODE_BLOCK_COPY_LABEL_ID } from "@/lib/code-block/ids";

const RESET_MS = 2000;

function selectText(node: Element) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  selection.removeAllRanges();
  selection.addRange(range);
}

export function CodeBlockCopy({
  label,
  copiedLabel,
}: {
  label?: string;
  copiedLabel?: string;
}) {
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const timers = new Map<HTMLElement, number>();

    const onClick = async (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest<HTMLElement>("[data-cb-copy]");
      if (!button) return;
      const code = button.closest(".cb")?.querySelector("pre code");
      if (!code) return;

      try {
        await navigator.clipboard.writeText(code.textContent ?? "");
      } catch {
        selectText(code);
        return;
      }

      button.dataset.copied = "true";
      setAnnouncement(copiedLabel ?? "");
      window.clearTimeout(timers.get(button));
      timers.set(
        button,
        window.setTimeout(() => {
          delete button.dataset.copied;
          setAnnouncement("");
        }, RESET_MS),
      );
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [copiedLabel]);

  return (
    <>
      <span id={CODE_BLOCK_COPY_LABEL_ID} hidden>
        {label}
      </span>
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </>
  );
}

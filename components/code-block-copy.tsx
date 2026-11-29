"use client";

import { useEffect, useState } from "react";

const RESET_MS = 2000;
const MANUAL_RESET_MS = 4000;

function selectText(node: Element) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  selection.removeAllRanges();
  selection.addRange(range);
}

function copyShortcut(): string {
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } })
      .userAgentData?.platform ?? navigator.platform;
  return /mac|iphone|ipad/i.test(platform) ? "⌘C" : "Ctrl+C";
}

function updateOverflow(pre: HTMLElement) {
  const overflow = pre.scrollWidth - pre.clientWidth;
  if (overflow <= 1) {
    delete pre.dataset.overflow;
    return;
  }
  pre.dataset.overflow =
    pre.scrollLeft >= overflow - 1 ? "end" : "true";
}

export function CodeBlockCopy({
  label,
  copiedLabel,
  manualLabel,
}: {
  label?: string;
  copiedLabel?: string;
  manualLabel?: string;
}) {
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const timers = new Map<HTMLElement, number>();

    const sync = () => {
      document.querySelectorAll<HTMLElement>(".cb").forEach((block) => {
        const button = block.querySelector<HTMLElement>("[data-cb-copy]");
        if (button && label) button.setAttribute("aria-label", label);
        const pre = block.querySelector<HTMLElement>("pre");
        if (pre) updateOverflow(pre);
      });
    };

    const reset = (button: HTMLElement, ms: number) => {
      window.clearTimeout(timers.get(button));
      timers.set(
        button,
        window.setTimeout(() => {
          delete button.dataset.copied;
          delete button.dataset.manual;
          setAnnouncement("");
        }, ms),
      );
    };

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
        if (window.matchMedia("(pointer: coarse)").matches) return;
        const hint = (manualLabel ?? "").replace(/\{key\}/g, copyShortcut());
        button.dataset.manual = hint;
        setAnnouncement(hint);
        reset(button, MANUAL_RESET_MS);
        return;
      }

      button.dataset.copied = "true";
      setAnnouncement(copiedLabel ?? "");
      reset(button, RESET_MS);
    };

    const onScroll = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.matches(".cb pre")) {
        updateOverflow(target);
      }
    };

    let frame = 0;
    const scheduleSync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    };
    const observer = new MutationObserver(scheduleSync);
    observer.observe(document.body, { childList: true, subtree: true });

    sync();
    document.addEventListener("click", onClick);
    document.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", scheduleSync);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("click", onClick);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", scheduleSync);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [label, copiedLabel, manualLabel]);

  return (
    <span className="sr-only" aria-live="polite">
      {announcement}
    </span>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useSyncedTab } from "@/lib/use-synced-tab";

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

function applyPackageManager(block: HTMLElement, chosen: string | null) {
  const tabs = block.querySelectorAll<HTMLElement>("[data-cb-pm]");
  const labels = Array.from(tabs, (tab) => tab.dataset.cbPm ?? "");
  const active = chosen && labels.includes(chosen) ? chosen : labels[0];
  tabs.forEach((tab) =>
    tab.setAttribute("aria-pressed", String(tab.dataset.cbPm === active)),
  );
  block.querySelectorAll<HTMLElement>("[data-cb-variant]").forEach((panel) => {
    panel.hidden = panel.dataset.cbVariant !== active;
  });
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
  const { chosen, choose } = useSyncedTab("pm");
  const chosenRef = useRef(chosen);

  useEffect(() => {
    chosenRef.current = chosen;
    document.querySelectorAll<HTMLElement>(".cb[data-pm]").forEach((block) => {
      applyPackageManager(block, chosen);
      block.querySelectorAll<HTMLElement>("pre").forEach(updateOverflow);
    });
  }, [chosen]);

  useEffect(() => {
    const timers = new Map<HTMLElement, number>();

    const sync = () => {
      document.querySelectorAll<HTMLElement>(".cb").forEach((block) => {
        const button = block.querySelector<HTMLElement>("[data-cb-copy]");
        if (button && label) button.setAttribute("aria-label", label);
        if (block.hasAttribute("data-pm")) applyPackageManager(block, chosenRef.current);
        block.querySelectorAll<HTMLElement>("pre").forEach(updateOverflow);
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
      const tab = target.closest<HTMLElement>("[data-cb-pm]");
      if (tab?.dataset.cbPm) {
        choose(tab.dataset.cbPm);
        return;
      }
      const button = target.closest<HTMLElement>("[data-cb-copy]");
      if (!button) return;
      const block = button.closest(".cb");
      const code =
        block?.querySelector("[data-cb-variant]:not([hidden]) pre code") ??
        block?.querySelector("pre code");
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
  }, [label, copiedLabel, manualLabel, choose]);

  return (
    <span className="sr-only" aria-live="polite">
      {announcement}
    </span>
  );
}

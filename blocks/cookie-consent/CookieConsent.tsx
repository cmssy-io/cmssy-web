"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { BlockProps } from "@cmssy/react";
import { CmssyLink } from "@/components/cmssy-locale";
import { setConsent, useConsent } from "@/components/consent";
import { ArrowUpRight, Check } from "lucide-react";
import css from "./consent.module.css";
import { OPEN_CONSENT_HASH, type ConsentChoice } from "@/lib/consent";
import { cn } from "@/lib/utils";
import type { cookieConsentProps } from "./block";

function CookieMark() {
  const id = useId();
  const shape = "M33 5a25 25 0 1 0 22 24q-9 2-11-8-12-2-11-16Z";
  return (
    <svg aria-hidden="true" className={css.mark} viewBox="0 0 62 62">
      <defs>
        <linearGradient id={id} x2=".35" y2="1">
          <stop stopColor="#83e8ff"/>
          <stop offset=".44" stopColor="#18baf8"/>
          <stop offset="1" stopColor="#0876cf"/>
        </linearGradient>
      </defs>
      <path d={shape} transform="translate(-2 4)" fill="#075497"/>
      <path d={shape} fill={`url(#${id})`} stroke="#ffffff55"/>
      <g fill="#08457f">
        <circle cx="21" cy="18" r="3.5"/>
        <circle cx="32" cy="31" r="4"/>
        <circle cx="16" cy="35" r="2.6"/>
        <circle cx="27" cy="45" r="2.4"/>
        <circle cx="43" cy="39" r="3"/>
      </g>
      <g className={css.crumbs}>
        <rect x="41" y="6" width="8" height="8" rx="2" fill="#00a8f0" transform="rotate(18 45 10)"/>
        <rect x="53" y="17" width="5" height="5" rx="1" fill="#35b4ef" transform="rotate(-16 55 19)"/>
      </g>
    </svg>
  );
}

export default function CookieConsent({
  content,
  context,
}: BlockProps<typeof cookieConsentProps>) {
  const { title, body, acceptLabel, rejectLabel, policyLabel, policyUrl } =
    content;
  const consent = useConsent();
  const [reopened, setReopened] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const inEditor = Boolean(context?.isPreview);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>(`a[href$="${OPEN_CONSENT_HASH}"]`);
      if (!link || inEditor) return;
      trigger.current = link;
      panel.current?.focus({ preventScroll: true });
      event.preventDefault();
      setReopened(true);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [inEditor]);

  useEffect(() => {
    if (reopened) panel.current?.focus({ preventScroll: true });
  }, [reopened]);

  // "pending" is the server render and hydration: the banner is in the HTML
  // for everyone, so it paints with the page rather than after the JS loads
  // (it was the mobile LCP element, 2.4 s late). A visitor who already chose
  // never sees it - the head script marks <html> and CSS hides the auto copy.
  const auto = !inEditor && !reopened;
  const open =
    inEditor || reopened || consent === "unset" || consent === "pending";

  useEffect(() => {
    const banner = panel.current;
    if (!banner || inEditor || !open) return;

    // Let the browser finish its own focus scroll before measuring overlap.
    let frame = 0;
    function checkFocus() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!banner) return;
        const panelBox = banner.getBoundingClientRect();
        // Only reserve extra space at the end when tabbing into the footer.
        document.documentElement.style.setProperty(
          "--consent-clearance",
          panelBox.height ? `${window.innerHeight - panelBox.top + 12}px` : "0px",
        );
        const target = document.activeElement;
        if (!target || target === document.body || banner.contains(target)) return;
        const box = target.getBoundingClientRect();
        if (box.right <= panelBox.left || box.left >= panelBox.right ||
            box.bottom <= panelBox.top || box.top >= panelBox.bottom) return;
        const x = (Math.max(box.left, panelBox.left) + Math.min(box.right, panelBox.right)) / 2;
        const y = (Math.max(box.top, panelBox.top) + Math.min(box.bottom, panelBox.bottom)) / 2;
        // A modal or the mobile menu may already be above the banner.
        if (!banner.contains(document.elementFromPoint(x, y))) return;
        window.scrollBy({ top: box.bottom - panelBox.top + 12, behavior: "instant" });
      });
    }

    const observer = new ResizeObserver(checkFocus);
    observer.observe(banner);
    document.addEventListener("focusin", checkFocus);
    window.addEventListener("resize", checkFocus);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.documentElement.style.removeProperty("--consent-clearance");
      document.removeEventListener("focusin", checkFocus);
      window.removeEventListener("resize", checkFocus);
    };
  }, [inEditor, open]);

  if (!open || !body || !acceptLabel || !rejectLabel) return null;

  function dismiss() {
    setReopened(false);
    trigger.current?.focus({ preventScroll: true });
    trigger.current = null;
  }

  function choose(choice: ConsentChoice) {
    if (inEditor) return;
    setConsent(choice);
    dismiss();
  }

  const saved = consent === "granted" || consent === "denied";
  return (
    <section
      ref={panel}
      role="region"
      tabIndex={-1}
      aria-label={title || acceptLabel}
      onKeyDown={(event) => {
        if (event.key === "Escape" && reopened && saved) dismiss();
      }}
      className={cn(
        auto && "cookie-consent--auto",
        css.panel,
        inEditor ? css.preview : css.floating,
      )}
    >
      <div className={css.heading}>
        <CookieMark />
        {title && <h2>{title}</h2>}
        {policyLabel && policyUrl && (
          <CmssyLink href={policyUrl} className={css.policy}>
            {policyLabel}<ArrowUpRight size={16} aria-hidden="true" />
          </CmssyLink>
        )}
      </div>
      <p>{body}</p>
      <div className={css.actions}>
        {(["denied", "granted"] as const).map((choice) => (
          <button
            key={choice}
            type="button"
            aria-pressed={saved && !inEditor ? consent === choice : undefined}
            onClick={() => choose(choice)}
          >
            {!inEditor && consent === choice && <Check size={16} aria-hidden="true" />}
            {choice === "denied" ? rejectLabel : acceptLabel}
          </button>
        ))}
      </div>
    </section>
  );
}

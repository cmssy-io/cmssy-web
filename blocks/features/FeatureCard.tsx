"use client";

import { useEffect, useRef, useState } from "react";
import type { BlockProps } from "@cmssy/react";
import { useCmssyLocale } from "@/components/cmssy-locale";
import type { featuresProps } from "./block";
import { BlockStudy } from "./BlockStudy";
import { examples, type Language } from "./example-copy";
import { demos } from "./examples";
import css from "./features.module.css";

type Feature = NonNullable<BlockProps<typeof featuresProps>["content"]["features"]>[number];

// Existing homepage entries predate the selector. Never tie a demo to its position.
const byTitle = new Map<string, keyof typeof demos>([
  ["Version history", "history"], ["Historia wersji", "history"],
  ["Native commerce", "commerce"], ["Natywny commerce", "commerce"],
  ["Forms & submissions", "forms"], ["Formularze i zgłoszenia", "forms"],
  ["Webhooks & typed API", "webhooks"], ["Webhooki i otypowane API", "webhooks"],
  ["Roles & permissions", "permissions"], ["Role i uprawnienia", "permissions"],
  ["Multilingual by default", "languages"], ["Wielojęzyczność domyślnie", "languages"],
]);

// Play one short preview on entry. The first interaction gives the visitor control.
function usePreview(delay: number, enabled: boolean) {
  const card = useRef<HTMLLIElement>(null);
  const [cue, setCue] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    const element = card.current;
    if (!element || !enabled || manual) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    let phase = 0;
    let visible = false;

    function sync() {
      window.clearTimeout(timer);
      if (!visible || reduced.matches || document.hidden || phase === 2) return;
      timer = window.setTimeout(() => {
        setCue(++phase);
        sync();
      }, phase === 0 ? delay : 1600);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.45;
      sync();
    }, { threshold: 0.45 });
    observer.observe(element);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [delay, enabled, manual]);

  return { card, cue, takeControl: () => setManual(true) };
}

export function FeatureCard({ feature, index }: { feature: Feature; index: number }) {
  const language = useCmssyLocale()?.current as Language;
  const kind = !feature.demo || feature.demo === "auto" ? byTitle.get(feature.title) : feature.demo;
  const Demo = examples[language] && kind && kind !== "none" ? demos[kind] : null;
  const { card, cue, takeControl } = usePreview(850 + (index % 3) * 520, !!Demo);

  return (
    <li ref={card} className={css.cell} data-kind={Demo ? kind : "basic"}
      onPointerDownCapture={takeControl} onFocusCapture={takeControl}>
      <div className={css.summary}>
        {!Demo && <BlockStudy index={index} />}
        <h3>{feature.title}</h3>
        <p>{feature.description}</p>
        {!Demo && feature.stat && <small>{feature.stat}</small>}
      </div>
      {Demo && <Demo lang={language} cue={cue} />}
    </li>
  );
}

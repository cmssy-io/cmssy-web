"use client";

import { useEffect, useRef, useState } from "react";
import {
  Braces, ChevronRight, FileText, Layers, MousePointer2, Pause,
  Play, RotateCcw, Type,
} from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { ActionLink } from "@/components/action-link";
import { BlockHeading } from "@/components/block-heading";
import { CmssyLink, useCmssyLocale } from "@/components/cmssy-locale";
import { CmssyMark } from "@/components/cmssy-mark";
import type { heroTwoProps } from "./block";
import styles from "./hero.module.css";

type Props = BlockProps<typeof heroTwoProps> & { blockType?: "hero" | "hero-2" };

const labels = {
  "en": {
    "home": "Home",
    "reset": "Reset",
    "pause": "Pause",
    "resume": "Resume",
    "edit": "Edit this page’s headline",
    "button": "Button text",
    "response": "API response",
    "demo": "Local demo",
    "ending": "for Next.js and Astro."
  },
  "pl": {
    "home": "Strona główna",
    "reset": "Przywróć",
    "pause": "Pauza",
    "resume": "Wznów",
    "edit": "Zmień nagłówek tej strony",
    "button": "Tekst przycisku",
    "response": "Odpowiedź API",
    "demo": "Demo lokalne",
    "ending": "dla Next.js i Astro."
  },
  "de": {
    "home": "Startseite",
    "reset": "Zurücksetzen",
    "pause": "Pause",
    "resume": "Fortsetzen",
    "edit": "Überschrift bearbeiten",
    "button": "Buttontext",
    "response": "API-Antwort",
    "demo": "Lokale Demo",
    "ending": "für Next.js und Astro."
  },
  "fr": {
    "home": "Accueil",
    "reset": "Réinitialiser",
    "pause": "Pause",
    "resume": "Reprendre",
    "edit": "Modifier le titre de la page",
    "button": "Texte du bouton",
    "response": "Réponse de l’API",
    "demo": "Démo locale",
    "ending": "pour Next.js et Astro."
  },
  "es": {
    "home": "Inicio",
    "reset": "Restablecer",
    "pause": "Pausa",
    "resume": "Reanudar",
    "edit": "Edita el título de la página",
    "button": "Texto del botón",
    "response": "Respuesta de la API",
    "demo": "Demo local",
    "ending": "para Next.js y Astro."
  }
};

export default function HeroTwo(props: Props) {
  const { headlineLead, headlineAccent, headlineTail, primaryButtonText } = props.content;
  const title = [headlineLead, headlineAccent, headlineTail].filter(Boolean).join(" ");
  return <Demo key={JSON.stringify([title, primaryButtonText, props.content.alternateEnding])} {...props} title={title} />;
}

// Both panels are real DOM. Route the return path through the column gap
// as the selected text wraps or the visitor changes the button width.
function useReturnPath(action: boolean) {
  const api = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState("");

  useEffect(() => {
    const source = api.current;
    const destination = target.current;
    if (!source || !destination) return;

    const measure = () => {
      const box = source.getBoundingClientRect();
      const end = destination.getBoundingClientRect();
      const x = end.right - box.left + 10;
      const y = end.top + end.height / 2 - box.top;
      if (action) {
        const center = end.left + end.width / 2 - box.left;
        const lane = end.top - box.top - 21;
        setPath(`M0 26 H-20 C-70 26 -20 ${lane} -78 ${lane} H${center + 10} q-10 0 -10 10`);
      } else {
        const mid = x * .68;
        setPath(`M0 26 H${mid + 24} C${mid - 14} 26 ${mid + 14} ${y} ${mid - 24} ${y} H${x}`);
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(source);
    observer.observe(destination);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [action]);

  return { api, target, path };
}

function Demo({ content, context, title, blockType = "hero-2" }: Props & { title: string }) {
  const {
    subheading, trustNote, primaryButtonText: rawAction, primaryButtonUrl,
    secondaryButtonText, secondaryButtonUrl, editLabel, buttonLabel,
  } = content;
  const language = useCmssyLocale()?.current;
  const ui = labels[language as keyof typeof labels] ?? labels.en;
  const [heading, setHeading] = useState<string>();
  const primaryButtonText = (rawAction ?? "").replace(/\s*[→↗]\s*$/u, "");
  const [action, setAction] = useState(primaryButtonText);
  const [editingAction, setEditingAction] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const root = useRef<HTMLElement>(null);
  const lead = content.headlineLead?.trim().replace(/\s+(and|i|und|et|y)$/i, "") || "";
  const prefix = lead && lead !== title
    ? lead
    : title.split(/\s+/).slice(0, -1).join(" ");
  const ending = content.alternateEnding?.trim() ||
    ui.ending;
  const alternate = `${prefix} ${ending}`;
  const canPlay = Boolean(prefix && title.startsWith(prefix) && alternate !== title && !reduced);
  const playing = canPlay && visible && !paused;
  const [frame, setFrame] = useState({ text: title, deleting: true, toAlternate: true });
  const { api, target, path } = useReturnPath(editingAction);
  const hasAction = Boolean(primaryButtonText && primaryButtonUrl);
  const changed = heading !== undefined || action !== primaryButtonText;
  const previewTitle = heading !== undefined ? heading.trim() || title : canPlay ? frame.text : title;
  const previewAction = action.trim() || primaryButtonText;
  const headingStyle = "font-heading text-[clamp(2.35rem,5vw,4.75rem)] leading-[1.02] font-bold tracking-[-.05em] [overflow-wrap:anywhere]";
  const fullTitle = content.headlineAccent ? (
    <>
      {content.headlineLead}{" "}
      <span className="inline-block max-w-full">{content.headlineAccent}</span>
      {content.headlineTail && ` ${content.headlineTail}`}
    </>
  ) : title;
  const fields = {
    heading: previewTitle,
    ...(hasAction && { button: previewAction }),
  };

  useEffect(() => {
    const section = root.current;
    if (!section) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(section);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const { text, deleting, toAlternate } = frame;
    const next = toAlternate ? alternate : title;
    const complete = text === title || text === alternate;
    const delay = deleting ? (complete ? 2200 : 35) : (text === prefix ? 250 : 68);
    const timer = window.setTimeout(() => {
      if (deleting) {
        const shorter = Array.from(text).slice(0, -1).join("");
        setFrame({ text: shorter, deleting: shorter !== prefix, toAlternate });
      } else {
        const longer = text + Array.from(next.slice(text.length))[0];
        const done = longer === next;
        setFrame({ text: longer, deleting: done, toAlternate: done ? !toAlternate : toAlternate });
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [playing, frame, prefix, alternate, title]);

  function selectField(button: boolean) {
    setPaused(true);
    setEditingAction(button);
  }

  return (
    <section ref={root} className={styles.hero} data-playing={playing}>
      <div className={`container ${styles.layout}`}>
        <div className="min-w-0">
          <div ref={editingAction ? undefined : target} className={`${styles.title} ${editingAction ? "" : styles.selection}`}>
            <BlockHeading
              block={blockType}
              content={content}
              context={context}
              fallback="h1"
              className={headingStyle}
            >
              {previewTitle === title ? fullTitle : previewTitle}
            </BlockHeading>
            {canPlay && !changed && (
              <>
                <div aria-hidden="true" className={`invisible ${headingStyle}`}>{fullTitle}</div>
                <div aria-hidden="true" className={`invisible ${headingStyle}`}>{alternate}</div>
              </>
            )}
          </div>
          {subheading && (
            <p className="mt-7 max-w-[46ch] text-base text-pretty text-muted-foreground sm:text-lead">
              {subheading}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm sm:mt-8 sm:gap-x-6 sm:text-base">
            {primaryButtonText && primaryButtonUrl && (
              <div ref={editingAction ? target : undefined} className={editingAction ? styles.selection : ""}>
                <ActionLink href={primaryButtonUrl} label={previewAction} />
              </div>
            )}
            {secondaryButtonText && secondaryButtonUrl && (
              <CmssyLink href={secondaryButtonUrl} className="font-medium underline decoration-elektryk underline-offset-6 hover:decoration-2">
                {secondaryButtonText}
              </CmssyLink>
            )}
          </div>
          {trustNote && <p className="mt-4 text-small text-muted-foreground">{trustNote}</p>}
        </div>

        <div className={styles.scene}>
          <div className={styles.studio}>
            <div className={styles.rail} aria-hidden="true">
              <CmssyMark className="mb-3 h-6" />
              <FileText size={18} />
              <Layers size={18} />
              <Braces size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 border-b border-border px-4 py-2 text-sm sm:px-5">
                <CmssyMark className="h-5 sm:hidden" />
                <span className="text-muted-foreground">{ui.home}</span>
                <ChevronRight className="text-muted-foreground" size={14} />
                <strong>Hero</strong>
                <button
                  type="button"
                  className={styles.control}
                  hidden={!changed && !canPlay}
                  onClick={() => {
                    if (changed) {
                      setHeading(undefined);
                      setFrame({ text: title, deleting: true, toAlternate: true });
                      setAction(primaryButtonText);
                      selectField(false);
                    } else {
                      setEditingAction(false);
                      setPaused(!paused);
                    }
                  }}
                >
                  {changed ? <RotateCcw size={14} /> : playing ? <Pause size={14} /> : <Play size={14} />}
                  {changed ? ui.reset : playing ? ui.pause : ui.resume}
                </button>
              </div>
              <div className="grid gap-4 p-4 sm:p-5" onPointerDown={() => setPaused(true)}>
                <label className={styles.field}>
                  <span><Type size={15} />{editLabel || ui.edit}</span>
                  <input
                    data-active={!editingAction}
                    value={heading ?? previewTitle}
                    placeholder={title}
                    onFocus={(event) => {
                      selectField(false);
                      event.target.select();
                    }}
                    onChange={(event) => setHeading(event.target.value)}
                    maxLength={Math.max(title.length, alternate.length, 60)}
                    autoComplete="off"
                  />
                </label>
                {hasAction && (
                  <label className={styles.field}>
                    <span><MousePointer2 size={15} />{buttonLabel || ui.button}</span>
                    <input
                      data-active={editingAction}
                      value={action}
                      placeholder={primaryButtonText}
                      onFocus={(event) => {
                        selectField(true);
                        event.target.select();
                      }}
                      onChange={(event) => setAction(event.target.value)}
                      maxLength={Math.max(primaryButtonText.length, 28)}
                      autoComplete="off"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          <div ref={api} className={styles.api}>
            <div className={styles.pipe} aria-hidden="true" />
            {path && (
              <svg className={styles.wire} aria-hidden="true">
                <path d={path} opacity=".7" />
                <path key={editingAction ? action : heading ?? String(frame.toAlternate)} d={path} pathLength="1" className={styles.signal} />
              </svg>
            )}
            <div className="flex items-center gap-2 border-b border-paper/10 px-4 py-3.5 text-sm text-paper-soft sm:px-5">
              <Braces size={17} className="text-elektryk-300" />
              {ui.response}
              <span className="ml-auto text-xs text-paper-dim">
                {ui.demo}
              </span>
            </div>
            <div className={styles.response}>
              {canPlay && !changed && [title, alternate].map((text) => (
                <div key={text} aria-hidden="true">{JSON.stringify({ ...fields, heading: text }, null, 2)}</div>
              ))}
              <pre>
                {"{\n"}
                {Object.entries(fields).map(([name, value], i) => (
                  <span key={name} className={editingAction === (name === "button") ? styles.active : ""}>
                    {"  "}<span className="text-elektryk-300">"{name}"</span>{": "}
                    <span key={playing ? name : value} className={styles.value}>{JSON.stringify(value)}</span>
                    {i === 0 && hasAction ? "," : ""}{"\n"}
                  </span>
                ))}
                {"}"}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, LoaderCircle, Pause, Play, RotateCcw, ShoppingBag } from "lucide-react";
import { CmssyMark } from "@/components/cmssy-mark";
import guji from "./ethiopia-guji.webp";
import huila from "./colombia-huila.webp";
import styles from "./demo.module.css";

export const demoText = {
  en: {
    originalPrompt: "Add a pricing section in German to the home page.",
    originalTitle: "AI that edits your content. Never code you paste.",
    originalLead: "Connect Claude, Cursor or any other MCP client to cmssy's MCP server and it works inside your workspace - creating pages, writing copy, and translating. It edits structured content directly, so nothing lands in your repo unreviewed.",
    title: "Ask Claude for a change. Review it in your CMS.",
    lead: "Claude uses Cmssy’s MCP tools to edit your page blocks. You preview the draft and decide when to publish.",
    note: "Interactive demo using the Ardel catalog. Changes stay in your browser.",
    prompt: "Feature Colombia Huila on the homepage. Update the photo and tasting notes. Leave it as a draft.",
    steps: ["Find the homepage hero", "Look up Colombia Huila", "Update the hero block"],
    ready: "Draft ready for review", typing: "Writing request", running: "Preparing draft", waiting: "Paused",
    views: ["Published", "Draft"], compare: "Compare versions", preview: "Homepage preview",
    controls: ["Play", "Pause", "Replay"], label: "Interactive demo", pick: "Roaster’s pick",
    countries: ["Ethiopia", "Colombia"], notes: ["Jasmine, bergamot, ripe peach", "Red cherry, panela, cacao nib"],
    shop: "Shop the lot", coffee: "Coffee", gear: "Brew gear", cart: "Cart",
  },
  pl: {
    originalPrompt: "Dodaj sekcję z cennikiem po niemiecku na stronie głównej.",
    originalTitle: "AI, które edytuje twój content. Nigdy kod, który wklejasz.",
    originalLead: "Podłącz Claude'a, Cursora albo dowolnego innego klienta MCP do serwera MCP cmssy, a będzie pracował wewnątrz twojego workspace'u - tworząc strony, pisząc teksty i tłumacząc. Edytuje ustrukturyzowaną treść bezpośrednio, więc nic nie ląduje w twoim repo bez przeglądu.",
    title: "Poproś Claude’a o zmianę. Oceń szkic w CMS.",
    lead: "Przez MCP Claude edytuje bloki strony w Cmssy. Ty sprawdzasz szkic i decydujesz o publikacji.",
    note: "Interaktywne demo z katalogiem Ardel. Zmiany zostają w przeglądarce.",
    prompt: "Wyróżnij kawę Colombia Huila na stronie głównej. Zmień zdjęcie i nuty smakowe. Zapisz jako szkic.",
    steps: ["Odczyt bloku hero", "Wyszukanie kawy Colombia Huila", "Aktualizacja bloku hero"],
    ready: "Szkic gotowy do oceny", typing: "Wpisywanie polecenia", running: "Tworzenie szkicu", waiting: "Wstrzymano",
    views: ["Opublikowane", "Szkic"], compare: "Porównaj wersje", preview: "Podgląd strony głównej",
    controls: ["Odtwórz", "Pauza", "Powtórz"], label: "Interaktywne demo", pick: "Wybór palarni",
    countries: ["Etiopia", "Kolumbia"], notes: ["Jaśmin, bergamotka, dojrzała brzoskwinia", "Czereśnia, panela, ziarna kakao"],
    shop: "Kup tę partię", coffee: "Kawa", gear: "Sprzęt", cart: "Koszyk",
  },
};

const tools = ["get_page", "list_products", "update_block_content"];
const products = [guji, huila];

// A single playback clock keeps the prompt, tool calls and preview in sync.
const timing = { typed: 3000, read: 3450, find: 4550, write: 5650, send: 6150, apply: 7100, end: 9300 };

const cues = Object.values(timing).reverse();

function usePlayback() {
  const frame = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(true);
  const [time, setTime] = useState(0);
  const clock = useRef(0);
  const [reduced, setReduced] = useState(false);
  const done = time >= timing.end;
  const playing = visible && started && !paused && !done;

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(media.matches);
      setPaused(media.matches);
    };
    sync();
    media.addEventListener("change", sync);
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.intersectionRatio >= 0.7 || entry.intersectionRect.height >= window.innerHeight * 0.7) {
        setStarted(true);
      }
    }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
    observer.observe(element);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = Math.min(now - last, 100);
      last = now;
      if (document.hidden) return;
      clock.current = Math.min(clock.current + elapsed, timing.end);
      // Only typing needs character-level renders. CSS handles movement between cues.
      const nowMs = clock.current;
      if (nowMs < timing.typed) setTime(nowMs);
      else setTime(cues.find(cue => cue <= nowMs) ?? 0);
    }, 40);
    return () => window.clearInterval(timer);
  }, [playing]);

  function seek(ms: number) {
    clock.current = ms;
    setTime(ms);
  }

  function play() {
    setStarted(true);
    setPaused(false);
  }
  return { frame, time, seek, done, playing, play, pause: () => setPaused(true), reduced };
}

export function ArdelDemo({ language }: { language: keyof typeof demoText }) {
  const copy = demoText[language];
  const { frame, time, seek, done, playing, play, pause, reduced } = usePlayback();
  const [showPublished, setShowPublished] = useState(false);
  const applied = time >= timing.apply;
  const version = applied && !showPublished ? 1 : 0;
  const action = copy.controls[done ? 2 : playing ? 1 : 0];
  const step = [timing.read, timing.find, timing.write, timing.apply]
    .filter(start => time >= start).length - 1;
  const typing = time < timing.typed && !reduced;
  const prefix = Math.max(0, copy.prompt.indexOf("Colombia"));
  const count = typing ? prefix + Math.floor((copy.prompt.length - prefix) * time / timing.typed) : copy.prompt.length;
  const sending = time >= timing.send && !applied;

  const source = useRef<HTMLElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState("");
  useEffect(() => {
    const box = frame.current;
    const start = source.current;
    const end = target.current;
    if (!box || !start || !end) return;
    const measure = () => {
      const root = box.getBoundingClientRect();
      const a = start.getBoundingClientRect();
      const b = end.getBoundingClientRect();
      const y = a.top + a.height / 2 - root.top;
      const tx = b.left - root.left - 7;
      const ty = b.top + b.height / 2 - root.top;
      if (b.left > a.right) {
        const x = a.right - root.left + 8;
        const bend = tx - 48;
        setPath(`M${x} ${y} H${bend - 22} C${bend + 20} ${y} ${bend - 20} ${ty} ${tx} ${ty}`);
      } else {
        const x = 16;
        setPath(`M${x} ${y - a.height / 2} H12 Q5 ${y - a.height / 2} 5 ${y + 7} V${ty - 7} Q5 ${ty} ${tx} ${ty}`);
      }
    };
    const observer = new ResizeObserver(measure);
    [box, start, end].forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [frame]);

  function playback() {
    if (done) {
      setShowPublished(false);
      seek(0);
      play();
    } else if (playing) {
      pause();
    } else {
      play();
    }
  }

  return (
    <div className={styles.frame} ref={frame} data-paused={!playing && !done}
      data-sending={sending} data-updating={applied && !done} role="group" aria-label={copy.label}>
      {sending && !reduced && path && (
        <svg className={styles.transfer} aria-hidden="true">
          <path d={path} pathLength="1" />
          <path d={path} pathLength="1" />
        </svg>
      )}
      <div className={styles.thread}>
        <div className={styles.toolbar}>
          <CmssyMark className="h-5 w-auto text-paper" />
          <strong>Claude <span>×</span> Cmssy MCP</strong>
          <button type="button" onClick={playback} aria-label={action} title={action}>
            {done ? <RotateCcw /> : playing ? <Pause /> : <Play />}
          </button>
        </div>
        <div className={styles.body}>
          <p className={styles.prompt}>
            <span className="sr-only">{copy.prompt}</span>
            <span aria-hidden="true">
              {copy.prompt.slice(0, count)}
              {typing && <span className={styles.caret} />}
              <span className="invisible">{copy.prompt.slice(count)}</span>
            </span>
          </p>
          <ol className={styles.steps}>
            {tools.map((tool, i) => (
              <li key={tool} data-state={i < step ? "done" : i === step ? "active" : "pending"}>
                <span>
                  {i < step ? <Check /> : i === step ? <LoaderCircle /> : i + 1}
                </span>
                <div>{copy.steps[i]}<code ref={i === 2 ? source : undefined}>{tool}</code></div>
              </li>
            ))}
          </ol>
          <div className={styles.status} data-ready={applied} role="status">
            {applied ? copy.ready : !playing ? copy.waiting : step < 0 ? copy.typing : copy.running}
          </div>
        </div>
      </div>
      <div className={styles.preview}>
        <div className={styles.toolbar}>
          <span>{copy.preview}</span>
          <div role="group" aria-label={copy.compare} className={styles.switcher}>
            {copy.views.map((view, index) => (
              <button key={view} type="button" aria-pressed={version === index}
                onClick={() => {
                  if (index === version) return;
                  seek(timing.end);
                  setShowPublished(index === 0);
                }}>
                {view}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.store}>
          <div className={styles.nav}>
            <span>{copy.coffee}&emsp; {copy.gear}</span>
            <b>ARDEL</b>
            <span>{copy.cart} <ShoppingBag size={14} /></span>
          </div>
          <div className={styles.hero}>
            {products.map((image, i) => (
              <Image key={image.src} src={image} alt="" aria-hidden="true" unoptimized
                className={styles.bag} data-visible={i === version} />
            ))}
            <div className={styles.photoSelection} aria-hidden="true" />
            <div className={styles.copy}>
              <small>{copy.pick}&emsp; /&emsp;250 g</small>
              <div className={styles.details} aria-live="polite" aria-atomic="true">
                <div className={styles.name} ref={target}>
                  <span key={version}>{copy.countries[version]}<br /><i>{version ? "Huila" : "Guji"}</i></span>
                </div>
                <p><span key={version}>{copy.notes[version]}</span></p>
              </div>
              <span className={styles.shop}>{copy.shop} <ArrowUpRight size={15} /></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

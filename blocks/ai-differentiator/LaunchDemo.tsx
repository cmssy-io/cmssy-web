import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  LoaderCircle,
  Pause,
  Play,
  RotateCcw,
  Layers,
} from "lucide-react";
import { CmssyMark } from "@/components/cmssy-mark";
import styles from "./demo.module.css";

import type { BlockProps } from "@cmssy/react";
import type { aiDifferentiatorProps } from "./block";

const tools = ["get_page", "list_block_types", "update_block_content"];

// A single playback clock keeps the prompt, tool calls and preview in sync.
const timing = {
  typed: 3000,
  read: 3450,
  find: 4550,
  write: 5650,
  send: 6150,
  apply: 7100,
  end: 9300,
};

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
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (
          entry.intersectionRatio >= 0.7 ||
          entry.intersectionRect.height >= window.innerHeight * 0.7
        ) {
          setStarted(true);
        }
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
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
      else setTime(cues.find((cue) => cue <= nowMs) ?? 0);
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
  return {
    frame,
    time,
    seek,
    done,
    playing,
    play,
    pause: () => setPaused(true),
    reduced,
  };
}

export function LaunchDemo({ content }: Pick<BlockProps<typeof aiDifferentiatorProps>, "content">) {
  const copy = {
    note: content.demoNote ?? "",
    prompt: content.demoPrompt ?? "",
    steps: (content.demoSteps ?? "").split(/\r?\n/).slice(0, 3),
    ready: content.demoReady ?? "",
    typing: content.demoTyping ?? "",
    running: content.demoRunning ?? "",
    waiting: content.demoWaiting ?? "",
    views: (content.demoViews ?? "").split(/\r?\n/).slice(0, 2),
    compare: content.demoCompare ?? "",
    preview: content.demoPreview ?? "",
    controls: (content.demoControls ?? "").split(/\r?\n/).slice(0, 3),
    label: content.demoLabel ?? "",
    headlines: (content.demoHeadlines ?? "").split(/\r?\n/).slice(0, 2),
    descriptions: (content.demoDescriptions ?? "").split(/\r?\n/).slice(0, 2),
    actions: (content.demoActions ?? "").split(/\r?\n/).slice(0, 2),
    nav: (content.demoNav ?? "").split(/\r?\n/).slice(0, 3),
    viewsLabel: (content.demoViewsLabel ?? "").split(/\r?\n/).slice(0, 2),
    days: (content.demoDays ?? "").split(/\r?\n/).slice(0, 5),
    tasks: (content.demoTasks ?? "").split(/\r?\n/).slice(0, 4),
    columns: (content.demoColumns ?? "").split(/\r?\n/).slice(0, 3),
    brand: content.demoBrand ?? "",
    workspace: content.demoWorkspace ?? "",
    members: (content.demoMembers ?? "").split(/\r?\n/).slice(0, 3),
    assistant: content.demoAssistant ?? "",
    server: content.demoServer ?? "",
  };
  const { frame, time, seek, done, playing, play, pause, reduced } = usePlayback();
  const [showPublished, setShowPublished] = useState(false);
  const applied = time >= timing.apply;
  const version = applied && !showPublished ? 1 : 0;
  const action = copy.controls[done ? 2 : playing ? 1 : 0];
  const step =
    [timing.read, timing.find, timing.write, timing.apply].filter(
      (start) => time >= start,
    ).length - 1;
  const typing = time < timing.typed && !reduced;
  const prefix = copy.prompt.indexOf(" ") + 1;
  const count = typing
    ? prefix + Math.floor(((copy.prompt.length - prefix) * time) / timing.typed)
    : copy.prompt.length;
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
        setPath(
          `M${x} ${y} H${bend - 22} C${bend + 20} ${y} ${bend - 20} ${ty} ${tx} ${ty}`,
        );
      } else {
        const x = 16;
        setPath(
          `M${x} ${y - a.height / 2} H12 Q5 ${y - a.height / 2} 5 ${y + 7} V${ty - 7} Q5 ${ty} ${tx} ${ty}`,
        );
      }
    };
    const observer = new ResizeObserver(measure);
    [box, start, end].forEach((el) => observer.observe(el));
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
    <div
      className={styles.frame}
      ref={frame}
      data-paused={!playing && !done}
      data-updating={applied && !done}
      role="group"
      aria-label={copy.label}
    >
      {sending && !reduced && path && (
        <svg className={styles.transfer} aria-hidden="true">
          <path d={path} pathLength="1" />
          <path d={path} pathLength="1" />
        </svg>
      )}
      <div className={styles.thread}>
        <div className={styles.toolbar}>
          <CmssyMark className="h-5 w-auto text-paper" />
          <strong>
            {copy.assistant} <span>×</span> {copy.server}
          </strong>
          <button
            type="button"
            onClick={playback}
            aria-label={action}
            title={action}
          >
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
              <li
                key={tool}
                data-state={
                  i < step ? "done" : i === step ? "active" : "pending"
                }
              >
                <span>
                  {i < step ? <Check /> : i === step ? <LoaderCircle /> : i + 1}
                </span>
                <div>
                  {copy.steps[i]}
                  <code ref={i === 2 ? source : undefined}>{tool}</code>
                </div>
              </li>
            ))}
          </ol>
          <div className={styles.status} data-ready={applied} role="status">
            {applied
              ? copy.ready
              : !playing
                ? copy.waiting
                : step < 0
                  ? copy.typing
                  : copy.running}
          </div>
        </div>
      </div>
      <div className={styles.preview}>
        <div className={styles.toolbar}>
          <span>{copy.preview}</span>
          <div
            role="group"
            aria-label={copy.compare}
            className={styles.switcher}
          >
            {copy.views.map((view, index) => (
              <button
                key={view}
                type="button"
                aria-pressed={version === index}
                onClick={() => {
                  if (index === version) return;
                  seek(timing.end);
                  setShowPublished(index === 0);
                }}
              >
                {view}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.site}>
          <div className={styles.nav}>
            <strong>
              <Layers /> {copy.brand}
            </strong>
            <span>{copy.nav[0]}</span>
            <span>{copy.nav[1]}</span>
            <span>{copy.nav[2]}</span>
          </div>
          <div className={styles.hero} aria-live="polite" aria-atomic="true">
            <div className={styles.name} ref={target}>
              <span key={version}>{copy.headlines[version]}</span>
            </div>
            <p key={copy.descriptions[version]}>{copy.descriptions[version]}</p>
            <span className={styles.cta}>
              {copy.actions[version]} <ArrowUpRight />
            </span>
          </div>
          <div className={styles.app}>
            <div className={styles.appBar}>
              <b>{copy.workspace} / {copy.viewsLabel[version]}</b>
              {copy.members.map((member,i) => <span key={i}>{member}</span>)}
            </div>
            {version ? (
              <div className={styles.timeline}>
                {copy.days.map((day) => (
                  <small key={day}>{day}</small>
                ))}
                {copy.tasks.map((task, i) => (
                  <span
                    key={task}
                    style={{
                      gridRow: i + 2,
                      gridColumn: i + 1 + " / span 2",
                      animationDelay: 70 * i + "ms",
                    }}
                  >
                    {task}
                  </span>
                ))}
              </div>
            ) : (
              <div className={styles.board}>
                {copy.columns.map((column, i) => (
                  <div key={column}>
                    <small>{column}</small>
                    {copy.tasks
                      .filter((_, n) => [2, 1, 0, 0][n] === i)
                      .map((task) => (
                        <span key={task}>{task}</span>
                      ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

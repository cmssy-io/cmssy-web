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

export const demoText = {
  de: {
    title: "Bitte Claude um eine Änderung. Prüfe den Entwurf im CMS.",
    lead: "Claude bearbeitet die Blöcke deiner Seite über die MCP-Tools von Cmssy. Du prüfst den Entwurf und entscheidest, wann er veröffentlicht wird.",
    note: "Interaktive SaaS-Demo. Änderungen bleiben in deinem Browser.",
    prompt:
      "Kündige die Zeitleiste auf der Startseite an. Zeige die neue Ansicht und ändere den Button in „Zeitleiste testen“. Speichere den Entwurf.",
    steps: [
      "Startseite lesen",
      "Hero-Felder prüfen",
      "Hero-Block aktualisieren",
    ],
    ready: "Entwurf bereit zur Prüfung",
    typing: "Anfrage eingeben",
    running: "Entwurf wird erstellt",
    waiting: "Pausiert",
    views: ["Veröffentlicht", "Entwurf"],
    compare: "Versionen vergleichen",
    preview: "Vorschau der Startseite",
    controls: ["Abspielen", "Pause", "Wiederholen"],
    label: "Interaktive Demo",
    headlines: ["Ein Teamboard", "Ein Zeitplan"],
    descriptions: [
      "Alle Aufgaben auf einem Board.",
      "Alle Termine von der Recherche bis zum Start.",
    ],
    actions: ["Board erstellen", "Zeitleiste testen"],
    nav: ["Produkt", "Preise", "Anmelden"],
    viewsLabel: ["Board", "Zeitleiste"],
    days: ["Mo", "Di", "Mi", "Do", "Fr"],
    tasks: ["Analyse", "Design", "Code", "Start"],
    columns: ["Offen", "In Arbeit", "Fertig"],
  },
  fr: {
    title:
      "Demandez une modification à Claude. Vérifiez le brouillon dans le CMS.",
    lead: "Claude utilise les outils MCP de Cmssy pour modifier les blocs de votre page. Vous vérifiez le brouillon et décidez quand le publier.",
    note: "Démo SaaS interactive. Les modifications restent dans votre navigateur.",
    prompt:
      "Annonce la chronologie sur la page d’accueil. Affiche la nouvelle vue et remplace le bouton par « Tester la chronologie ». Enregistre un brouillon.",
    steps: [
      "Lire la page d’accueil",
      "Vérifier les champs du bloc Hero",
      "Modifier le bloc Hero",
    ],
    ready: "Brouillon prêt à relire",
    typing: "Saisie de la demande",
    running: "Création du brouillon",
    waiting: "En pause",
    views: ["En ligne", "Brouillon"],
    compare: "Comparer les versions",
    preview: "Aperçu de l’accueil",
    controls: ["Lire", "Pause", "Rejouer"],
    label: "Démo interactive",
    headlines: ["Un tableau partagé", "Un plan commun"],
    descriptions: [
      "Toutes les tâches de l’équipe au même endroit.",
      "Visualisez les délais, de l’étude au lancement.",
    ],
    actions: ["Créer un tableau", "Tester la chronologie"],
    nav: ["Produit", "Tarifs", "Connexion"],
    viewsLabel: ["Tableau", "Chronologie"],
    days: ["Lun", "Mar", "Mer", "Jeu", "Ven"],
    tasks: ["Étude", "Design", "Code", "Sortie"],
    columns: ["À faire", "En cours", "Terminé"],
  },
  es: {
    title: "Pide un cambio a Claude. Revisa el borrador en el CMS.",
    lead: "Claude usa las herramientas MCP de Cmssy para editar los bloques de tu página. Tú revisas el borrador y decides cuándo publicarlo.",
    note: "Demo interactiva de SaaS. Los cambios se quedan en tu navegador.",
    prompt:
      "Anuncia el cronograma en la página de inicio. Muestra la nueva vista y cambia el botón a «Probar el cronograma». Guarda un borrador.",
    steps: [
      "Leer la página de inicio",
      "Revisar los campos del bloque Hero",
      "Actualizar el bloque Hero",
    ],
    ready: "Borrador listo para revisar",
    typing: "Escribiendo la solicitud",
    running: "Preparando el borrador",
    waiting: "En pausa",
    views: ["Publicado", "Borrador"],
    compare: "Comparar versiones",
    preview: "Vista previa del inicio",
    controls: ["Reproducir", "Pausar", "Repetir"],
    label: "Demo interactiva",
    headlines: ["Un solo tablero", "Un plan común"],
    descriptions: [
      "Organiza las tareas de todo el equipo.",
      "Consulta cada fecha, del estudio al lanzamiento.",
    ],
    actions: ["Crear tablero", "Probar el cronograma"],
    nav: ["Producto", "Precios", "Entrar"],
    viewsLabel: ["Tablero", "Cronograma"],
    days: ["Lun", "Mar", "Mié", "Jue", "Vie"],
    tasks: ["Estudio", "Diseño", "Código", "Estreno"],
    columns: ["Pendiente", "En curso", "Listo"],
  },
  en: {
    originalPrompt: "Add a pricing section in German to the home page.",
    originalTitle: "AI that edits your content. Never code you paste.",
    originalLead:
      "Connect Claude, Cursor or any other MCP client to cmssy's MCP server and it works inside your workspace - creating pages, writing copy, and translating. It edits structured content directly, so nothing lands in your repo unreviewed.",
    title: "Ask Claude for a change. Review it in your CMS.",
    lead: "Claude uses Cmssy’s MCP tools to edit your page blocks. You preview the draft and decide when to publish.",
    note: "Interactive SaaS demo. Changes stay in your browser.",
    prompt:
      "Announce Timeline on the homepage. Show the new view and change the button to “Try Timeline”. Save a draft.",
    steps: [
      "Read the homepage",
      "Check the hero fields",
      "Update the hero block",
    ],
    ready: "Draft ready for review",
    typing: "Writing request",
    running: "Preparing draft",
    waiting: "Paused",
    views: ["Published", "Draft"],
    compare: "Compare versions",
    preview: "Homepage preview",
    controls: ["Play", "Pause", "Replay"],
    label: "Interactive demo",
    headlines: ["One team board", "One shared timeline"],
    descriptions: [
      "Organize your team’s work on one shared board.",
      "See every deadline from research to launch.",
    ],
    actions: ["Create a board", "Try Timeline"],
    nav: ["Product", "Pricing", "Sign in"],
    viewsLabel: ["Board", "Timeline"],
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    tasks: ["Research", "Design", "Build", "Launch"],
    columns: ["To do", "In progress", "Done"],
  },
  pl: {
    originalPrompt: "Dodaj sekcję z cennikiem po niemiecku na stronie głównej.",
    originalTitle: "AI, które edytuje twój content. Nigdy kod, który wklejasz.",
    originalLead:
      "Podłącz Claude'a, Cursora albo dowolnego innego klienta MCP do serwera MCP cmssy, a będzie pracował wewnątrz twojego workspace'u - tworząc strony, pisząc teksty i tłumacząc. Edytuje ustrukturyzowaną treść bezpośrednio, więc nic nie ląduje w twoim repo bez przeglądu.",
    title: "Poproś Claude’a o zmianę. Oceń szkic w CMS.",
    lead: "Przez MCP Claude edytuje bloki strony w Cmssy. Ty sprawdzasz szkic i decydujesz o publikacji.",
    note: "Interaktywne demo SaaS. Zmiany zostają w przeglądarce.",
    prompt:
      "Ogłoś premierę osi czasu na stronie głównej. Pokaż nowy widok i zmień przycisk na „Wypróbuj oś czasu”. Zapisz szkic.",
    steps: [
      "Odczyt strony głównej",
      "Sprawdzenie pól bloku hero",
      "Aktualizacja bloku hero",
    ],
    ready: "Szkic gotowy do oceny",
    typing: "Wpisywanie polecenia",
    running: "Tworzenie szkicu",
    waiting: "Wstrzymano",
    views: ["Opublikowane", "Szkic"],
    compare: "Porównaj wersje",
    preview: "Podgląd strony głównej",
    controls: ["Odtwórz", "Pauza", "Powtórz"],
    label: "Interaktywne demo",
    headlines: ["Zadania na tablicy", "Plan na osi czasu"],
    descriptions: [
      "Zobacz, kto nad czym pracuje.",
      "Od pierwszych badań po dzień premiery.",
    ],
    actions: ["Utwórz tablicę", "Wypróbuj oś czasu"],
    nav: ["Produkt", "Cennik", "Zaloguj się"],
    viewsLabel: ["Tablica", "Oś czasu"],
    days: ["Pon", "Wt", "Śr", "Czw", "Pt"],
    tasks: ["Badania", "Projekt", "Kod", "Premiera"],
    columns: ["Do zrobienia", "W toku", "Gotowe"],
  },
};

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

export function LaunchDemo({ language }: { language: keyof typeof demoText }) {
  const copy = demoText[language];
  const { frame, time, seek, done, playing, play, pause, reduced } =
    usePlayback();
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
            Claude <span>×</span> Cmssy MCP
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
              <Layers /> Tempo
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
              <b>Studio / {copy.viewsLabel[version]}</b>
              <span>MK</span>
              <span>JS</span>
              <span>AL</span>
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

"use client";

import { useId, useState } from "react";
import { Code2, Layers } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { useCmssyLocale } from "@/components/cmssy-locale";
import { CodeSnippet } from "@/components/code-snippet";
import { DocsClip } from "@/components/docs-clip";
import { ScrollHint } from "@/components/scroll-hint";
import type { twoAudiencesProps } from "./block";

type Cards = NonNullable<BlockProps<typeof twoAudiencesProps>["content"]["cards"]>;

// Only shorten the original homepage copy. Keep custom CMS text verbatim.
const compactCopy = new Map([
  ["FOR CONTENT TEAMS", "Editor"],
  ["FOR DEVELOPERS", "Developer"],
  ["DLA ZESPOŁÓW TREŚCI", "Edytor"],
  ["DLA DEWELOPERÓW", "Deweloper"],
  ["Marketers and editors change content and see exactly what ships. No tickets, no redeploys, no touching code.",
    "Edit a headline and check it on desktop and mobile before you publish."],
  ["cmssy never hosts your site. Render published content in your own Next.js app with the SDK and deploy it anywhere.",
    "Render published blocks in Next.js. Deploy wherever you like."],
  ["Marketing i redakcja zmieniają treść i widzą dokładnie to, co pójdzie na produkcję. Bez zgłoszeń, bez redeployów, bez dotykania kodu.",
    "Zmień nagłówek i sprawdź go na komputerze i telefonie przed publikacją."],
  ["cmssy nigdy nie hostuje twojej strony. Renderujesz opublikowaną treść we własnej aplikacji Next.js przez SDK i wdrażasz gdzie chcesz.",
    "Wyświetl opublikowane bloki w Next.js. Wdróż stronę, gdzie chcesz."],
]);

const labels = {
  "en": {
    "view": "Choose view",
    "fullscreen": "Full screen",
    "exit": "Exit full screen",
    "play": "Play",
    "pause": "Pause"
  },
  "pl": {
    "view": "Wybierz widok",
    "fullscreen": "Pełny ekran",
    "exit": "Zamknij pełny ekran",
    "play": "Odtwórz",
    "pause": "Pauza"
  },
  "de": {
    "view": "Ansicht wählen",
    "fullscreen": "Vollbild",
    "exit": "Vollbild verlassen",
    "play": "Abspielen",
    "pause": "Pause"
  },
  "fr": {
    "view": "Choisir la vue",
    "fullscreen": "Plein écran",
    "exit": "Quitter le plein écran",
    "play": "Lire",
    "pause": "Pause"
  },
  "es": {
    "view": "Elegir vista",
    "fullscreen": "Pantalla completa",
    "exit": "Salir de pantalla completa",
    "play": "Reproducir",
    "pause": "Pausar"
  }
};

export function AudiencePreview({ cards, poster, video }: {
  cards: Cards;
  poster?: string;
  video?: string;
}) {
  const [active, setActive] = useState(0);
  const language = useCmssyLocale()?.current;
  const ui = labels[language as keyof typeof labels] ?? labels.en;
  const panelId = useId();
  const selected = cards[active] ? active : 0;
  const card = cards[selected];
  const caption = card.code ? card.codeLabel : card.wireframeCaption;
  const alt = caption || card.title;

  return (
    <div className="mt-10 grid items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-10 xl:gap-14">
      <div className="lg:pt-4">
        <div
          role="group"
          aria-label={ui.view}
          className="relative isolate flex rounded-xl border border-border bg-muted p-1"
        >
          <div className="pointer-events-none absolute inset-1 -z-10" aria-hidden="true">
            <div
              className="h-full rounded-lg bg-foreground shadow-sm motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
              style={{ width: `${100 / cards.length}%`, transform: `translateX(${selected * 100}%)` }}
            />
          </div>
          {cards.map((item, index) => (
            <button
              key={index}
              type="button"
              aria-controls={panelId}
              aria-pressed={selected === index}
              onClick={() => setActive(index)}
              className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-1 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-elektryk aria-pressed:text-background motion-safe:transition-colors"
            >
              {item.code ? <Code2 size={17} /> : <Layers size={17} />}
              <span className="wrap-anywhere">{compactCopy.get(item.kicker) ?? item.kicker}</span>
            </button>
          ))}
        </div>
        <div key={selected} className="mt-5 motion-safe:animate-[hero-scene-in_260ms_ease-out] lg:mt-9">
          <h3 className="font-heading text-h3 font-semibold leading-tight text-balance">{card.title}</h3>
          <p className="mt-3 leading-relaxed text-muted-foreground">
            {compactCopy.get(card.description) ?? card.description}
          </p>
        </div>
      </div>
      <figure id={panelId} className="min-w-0">
        <div key={selected} className="overflow-hidden rounded-xl border border-border shadow-[0_24px_50px_-25px_rgb(16_20_28/30%)] motion-safe:animate-[hero-scene-in_320ms_ease-out]">
          {card.code ? (
            <div className="flex aspect-[3/2] flex-col bg-ink text-paper">
              <div className="flex items-center gap-2 border-b border-paper/10 px-5 py-4 font-mono text-sm">
                <Code2 size={16} className="text-elektryk-300" />app/[[...path]]/page.tsx
              </div>
              <ScrollHint className="my-auto p-5 sm:p-10">
                <CodeSnippet code={card.code} className="text-sm leading-8 xl:text-base" />
              </ScrollHint>
            </div>
          ) : (
            <DocsClip
              mp4={video || "/ardel-editor.mp4"}
              poster={poster || (video ? undefined : "/ardel-editor.webp")}
              label={alt}
              fullscreenLabel={ui.fullscreen}
              exitLabel={ui.exit}
              playLabel={ui.play}
              pauseLabel={ui.pause}
              className="aspect-[3/2] w-full bg-ink object-contain"
            />
          )}
        </div>
        {caption && <figcaption className="mt-4 text-sm text-muted-foreground">{caption}</figcaption>}
      </figure>
    </div>
  );
}

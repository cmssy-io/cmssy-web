"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Search, X, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BlockHeading } from "@/components/block-heading";
import { CmssyLink, useCmssyLocale } from "@/components/cmssy-locale";
import { Container } from "@/components/container";
import { JsonLd } from "@/components/json-ld";
import { FigEyebrow } from "@/components/fig-eyebrow";
import type { faqProps } from "./block";
import { QuestionMark } from "./QuestionMark";
import StandardFaq from "./StandardFaq";
import css from "./faq.module.css";

const labels = {
  pl: ["Szukaj w pytaniach i odpowiedziach", "Wyczyść", "Rozwiń wszystkie", "Zwiń wszystkie", "Brak wyników", "Wyniki"],
  en: ["Search questions and answers", "Clear", "Expand all", "Collapse all", "No matches", "Results"],
  de: ["Fragen und Antworten durchsuchen", "Löschen", "Alle öffnen", "Alle schließen", "Keine Treffer", "Ergebnisse"],
  fr: ["Rechercher dans la FAQ", "Effacer", "Tout ouvrir", "Tout fermer", "Aucun résultat", "Résultats"],
  es: ["Buscar en preguntas y respuestas", "Borrar", "Expandir todo", "Contraer todo", "Sin resultados", "Resultados"],
};

const contact = {
  pl: ["Masz inne pytanie?", "Porozmawiajmy"],
  en: ["Still have questions?", "Talk to us"],
  de: ["Noch Fragen?", "Kontaktiere uns"],
  fr: ["D’autres questions ?", "Contactez-nous"],
  es: ["¿Tienes más preguntas?", "Hablemos"],
};

function highlight(text: string, query: string) {
  if (!query) return text;
  const pattern = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.split(new RegExp(`(${pattern})`, "iu")).map((chunk, index) =>
    index % 2 ? <mark key={index}>{chunk}</mark> : chunk
  );
}

function Answer({ text }: { text: string }) {
  const end = text.search(/[.!?](?=\s|$)/);
  if (end < 0 || end > 90) return text;
  return <><strong>{text.slice(0, end + 1)}</strong>{text.slice(end + 1)}</>;
}

type Props = BlockProps<typeof faqProps>;

export default function Faq(props: Props) {
  return props.content.fig?.replace(/^fig\s*/i, "") === "6.0"
    ? <HomepageFaq {...props} />
    : <StandardFaq {...props} />;
}

function HomepageFaq({ content, context }: Props) {
  const { fig = "", eyebrow = "", heading, headingHighlight, description, faqs = [] } = content;
  const locale = useCmssyLocale()?.current;
  const [search, clear, expand, collapse, empty, results] = labels[locale as keyof typeof labels] ?? labels.en;
  const [prompt, action] = contact[locale as keyof typeof contact] ?? contact.en;
  const items = faqs.flatMap(({ id, data: { question, answer } }) =>
    typeof question === "string" && question && typeof answer === "string" && answer
      ? [{ id, question, answer }] : []
  );
  const searchable = items.length > 8;
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(() => items.slice(0, 1).map(item => item.id));
  const [searchOpen, setSearchOpen] = useState<string[]>();
  const term = searchable ? query.trim() : "";
  const matches = term ? items.filter(({ question, answer }) =>
    [question, answer].some(text => text.toLowerCase().includes(term.toLowerCase()))
  ) : items;
  const ids = matches.map(item => item.id);
  const expanded = term ? searchOpen ?? ids : open;
  const change = term ? setSearchOpen : setOpen;
  const all = ids.every(id => expanded.includes(id));

  function reset() {
    setQuery("");
    setSearchOpen(undefined);
    input.current?.focus();
  }

  return (
    <section id="faq" className={`bg-muted py-section text-foreground ${css.section}`}>
      {items.length > 0 && (
        <JsonLd data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map(({ question, answer }) => ({
            "@type": "Question", name: question,
            acceptedAnswer: { "@type": "Answer", text: answer },
          })),
        }} />
      )}
      <Container>
        <div className={css.layout}>
          <div className={css.intro}>
            <div className={css.title}>
              <FigEyebrow fig={fig} label={eyebrow} />
              {(heading || headingHighlight) && (
                <BlockHeading block="faq" content={content} context={context}
                  className="mt-4 font-heading text-h2 font-semibold text-balance">
                  {heading} {headingHighlight}
                </BlockHeading>
              )}
              {description && <p className="mt-4 text-lead text-muted-foreground">{description}</p>}
            </div>
            <QuestionMark />
            {searchable && (
              <div className={css.search}>
                <Search size={18} aria-hidden="true" />
                <input ref={input} value={query} placeholder={search} aria-label={search}
                  onKeyDown={event => { if (event.key === "Escape") reset(); }}
                  onChange={event => { setQuery(event.target.value); setSearchOpen(undefined); }} />
                {query && <button type="button" aria-label={clear} onClick={reset}><X size={17} /></button>}
              </div>
            )}
            {searchable && <div className={css.controls}>
              {ids.length > 1 && (
                <button type="button" onClick={() => change(all ? [] : ids)}>
                  {all ? <ChevronsDownUp size={16}/> : <ChevronsUpDown size={16}/>}
                  {all ? collapse : expand}
                </button>
              )}
              <span role="status">{term && (ids.length ? `${results} · ${ids.length}` : empty)}</span>
            </div>}
          </div>
          {matches.length ? (
            <Accordion type="multiple" value={expanded} onValueChange={change} className={css.list}>
              {matches.map(({ id, question, answer }) => (
                <AccordionItem key={id} value={id} className={css.item}>
                  <AccordionTrigger className={css.trigger}>
                    <span>{highlight(question, term)}</span>
                    <span className={css.toggle} aria-hidden="true" />
                  </AccordionTrigger>
                  <AccordionContent forceMount className={css.answer}>
                    <p>{term ? highlight(answer, term) : <Answer text={answer} />}</p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : term && (
            <div className={css.empty}>
              <Search size={26} aria-hidden="true" />
              <strong>{empty} „{term}”</strong>
              <button type="button" onClick={reset}>{clear}</button>
            </div>
          )}
          <div className={css.contact}>
            <span>{prompt}</span>
            <CmssyLink href="/contact">{action}<ArrowUpRight size={18} aria-hidden="true" /></CmssyLink>
          </div>
        </div>
      </Container>
    </section>
  );
}

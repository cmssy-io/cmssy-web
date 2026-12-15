import Image from "next/image";
import { useEffect, useState } from "react";
import { Check, ChevronDown, Minus, Plus, RotateCcw, Send, ShoppingBag, PenLine, Globe2 } from "lucide-react";
import { mediaUrl } from "@cmssy/core";
// Unsplash photos: 0UVIZQb3BME, 9Mt_7Iq5_2Q, nmSc82Lw0Vw.
import css from "./features.module.css";

import type { ExampleCopy } from "./example-copy";

type Props = { copy: ExampleCopy; lang?: string; cue: number };

function History({ copy, cue }: Props) {
  const [current, setCurrent] = useState(13);
  const [selection, select] = useState<number>();
  const version = selection ?? (cue === 1 ? 12 : 13);
  const house = mediaUrl(copy.houseImage);
  const city = mediaUrl(copy.cityImage);
  const latest = version === 13;
  const restore = current === 13 ? 12 : 13;
  return (
    <div className={css.history}>
      <div className={css.page} aria-live="polite">
        {house && <Image src={house} alt="" fill unoptimized />}
        {city && <Image src={city} alt="" fill unoptimized data-active={latest} />}
        <div key={version}>
          <small>{copy.magazine} / {version}</small>
          {latest ? copy.city : copy.house}
          <i>{latest ? copy.sky : copy.sand}</i>
        </div>
      </div>
      <div className={css.versions}>
        {[13, 12].map(v => (
          <button key={v} type="button" aria-pressed={version === v} onClick={() => select(v)}>
            <span>v{v}</span>
            <small>{v === current ? copy.current : (v === 13 ? copy.cityLabel : copy.houseLabel)}</small>
          </button>
        ))}
        <button type="button" className={css.restore} onClick={() => {
          setCurrent(restore);
          select(restore);
        }}>
          <RotateCcw size={14} />{copy.restore} v{restore}
        </button>
      </div>
    </div>
  );
}

function Commerce({ copy, cue }: Props) {
  const [cart, setCart] = useState<number[]>();
  const counts = cart ?? [cue === 1 ? 2 : 1, 1];
  const prices = copy.productPrices.map(Number);
  const names = copy.names;
  const money = (n: number) => (copy.currency || "{n}").replace("{n}", String(n));
  function adjust(index: number, amount: number) {
    setCart(counts.map((n, i) => i === index ? n + amount : n));
  }
  return (
    <div className={css.cart}>
      {copy.images.map((image, i) => (
        <div className={css.item} key={names[i]}>
          {image && <Image src={image} alt="" width={52} height={52} unoptimized />}
          <div>{names[i]}<small>{copy.sizes[i]} · {money(prices[i])}</small></div>
          <div className={css.quantity}>
            <button type="button" aria-label={`${copy.decrease} - ${names[i]}`}
              disabled={counts[i] === 1} onClick={() => adjust(i, -1)}><Minus size={14}/></button>
            <span key={counts[i]}>{counts[i]}</span>
            <button type="button" aria-label={`${copy.increase} - ${names[i]}`}
              disabled={counts[i] === 99} onClick={() => adjust(i, 1)}><Plus size={14}/></button>
          </div>
        </div>
      ))}
      <div className={css.total}>
        <ShoppingBag size={16}/> {copy.total}
        <output><span key={counts.join("-")}>{money(counts[0]*prices[0] + counts[1]*prices[1])}</span></output>
      </div>
    </div>
  );
}

function Forms({ copy, cue }: Props) {
  const [choice, setChoice] = useState<number>();
  const [message, setMessage] = useState<string>();
  const [sent, setSent] = useState(false);
  const topics = copy.topics;
  const selected = (choice ?? cue) % topics.length;
  const topic = topics[selected];
  const suggestions = copy.suggestions;
  const body = message ?? suggestions[selected];
  return (
    <div className={css.form}>
      {sent ? (
        <div className={css.receipt} role="status">
          <Check size={18}/>{copy.receipt}
          <code>contact.topic = {topic}</code>
          <span>{body}</span>
        </div>
      ) : (
        <div className={css.fields}>
        <label data-cue={cue}>
          {copy.topic}
          <span>
            <select value={topic} onChange={event => setChoice(event.target.selectedIndex)}>
              {topics.map(t => <option key={t}>{t}</option>)}
            </select>
            <ChevronDown size={16}/>
          </span>
        </label>
        <input aria-label={copy.test} maxLength={100}
          value={body} onChange={event => setMessage(event.target.value)}
          placeholder={copy.message} />
        </div>
      )}
      <button type="button" className={css.action} disabled={!body.trim()} onClick={() => setSent(!sent)}>
        {sent ? <RotateCcw size={15}/> : <Send size={15}/>}
        {sent ? copy.again : copy.send}
      </button>
    </div>
  );
}

function Webhooks({ copy, cue }: Props) {
  const [request, setRequest] = useState<number>();
  const stage = request ?? cue;
  useEffect(() => {
    if (stage !== 1) return;
    const timer = window.setTimeout(() => setRequest(2), 850);
    return () => window.clearTimeout(timer);
  }, [stage]);
  return (
    <div className={css.console}>
      <code><b>{copy.method}</b> {copy.endpoint}</code>
      <code>{'{'}<br/>&nbsp; {JSON.stringify(copy.payloadKey)}: <em>{JSON.stringify(copy.payloadValue)}</em><br/>{'}'}</code>
      <div>
        <code key={stage} role="status">{stage === 2 ? `← ${copy.response}` : stage === 1 ? `→ ${copy.method} …` : copy.ready}</code>
        <button type="button" disabled={stage === 1} onClick={() => setRequest(1)}>
          <RotateCcw size={14}/>{copy.simulate}
        </button>
      </div>
    </div>
  );
}

function Permissions({ copy, cue }: Props) {
  const people = copy.people.map((name,i) => ({
    name, initials: name.split(" ").map(part => part[0]).join(""),
    role: i ? copy.publisher : copy.editor,
  }));
  const [selected, setSelected] = useState<number>();
  const [rights, setRights] = useState([[true, false], [true, true]]);
  const active = selected ?? (cue === 1 ? 1 : 0);
  const labels = copy.rights;
  return (
    <div className={css.rights}>
      <div className={css.people} role="group" aria-label={copy.team}>
        {people.map((person, i) => (
          <button key={person.name} type="button" aria-pressed={i === active}
            onClick={() => setSelected(i)}>
            <span aria-hidden="true">{person.initials}</span>
            <span>{person.name}<small>{person.role}</small></span>
          </button>
        ))}
      </div>
      {labels.map((label, i) => (
        <button key={label} type="button" className={css.permission} role="switch"
          aria-label={label + " - " + people[active]?.name} aria-checked={rights[active][i]}
          onClick={() => setRights(rows => rows.map((row, j) => j !== active ? row :
            row.map((value, k) => k === i ? !value : value)))}>
          {i === 0 ? <PenLine size={16}/> : <Globe2 size={16}/>}
          {label}<span/>
        </button>
      ))}
    </div>
  );
}

function Languages({ copy, lang, cue }: Props) {
  const [language, setLanguage] = useState<string>();
  const choices = copy.travel.map(item => item.code);
  const primary = Math.max(0, choices.indexOf(lang ?? ""));
  const locale = language && choices.includes(language) ? language : choices[(primary + Number(cue === 1)) % choices.length];
  const active = copy.travel.find(item => item.code === locale);
  if (!active) return null;
  const { guide, title, subtitle: ending } = active;
  return (
    <>
      {choices.length > 1 && <div className={css.languages} role="group" aria-label={copy.language}>
        {choices.map(option => (
          <button key={option} type="button" aria-pressed={option === locale}
            onClick={() => setLanguage(option)}>{option.toUpperCase()}</button>
        ))}
      </div>}
      <div className={css.editorial}>
        {active.image && <Image src={active.image} alt="" fill unoptimized />}
        <div key={locale} lang={locale}><small>{guide} / 01</small>
          {title} <i>{ending}</i>
        </div>
      </div>
    </>
  );
}

export const demos = {
  history: History, commerce: Commerce, forms: Forms, webhooks: Webhooks,
  permissions: Permissions, languages: Languages,
};

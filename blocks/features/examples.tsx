import Image from "next/image";
import { useEffect, useState } from "react";
import { Check, ChevronDown, Minus, Plus, RotateCcw, Send, ShoppingBag, PenLine, Globe2 } from "lucide-react";
import guji from "./ethiopia-guji.webp";
// Unsplash photos: 0UVIZQb3BME, 9Mt_7Iq5_2Q, nmSc82Lw0Vw.
import city from "./city.webp";
import house from "./house.webp";
import japan from "./japan.webp";
import mug from "./mug.webp";
import css from "./features.module.css";

type Props = { pl: boolean; cue: number };

function History({ pl, cue }: Props) {
  const [current, setCurrent] = useState(13);
  const [selection, select] = useState<number>();
  const version = selection ?? (cue === 1 ? 12 : 13);
  const latest = version === 13;
  const restore = current === 13 ? 12 : 13;
  return (
    <div className={css.history}>
      <div className={css.page} aria-live="polite">
        <Image src={house} alt="" fill unoptimized />
        <Image src={city} alt="" fill unoptimized data-active={latest} />
        <div key={version}>
          <small>FORMA / {version}</small>
          {latest ? (pl ? "Miasto" : "Urban") : (pl ? "Dom" : "Desert")}
          <i>{latest ? (pl ? "w pionie" : "heights") : (pl ? "na pustyni" : "house")}</i>
        </div>
      </div>
      <div className={css.versions}>
        {[13, 12].map(v => (
          <button key={v} type="button" aria-pressed={version === v} onClick={() => select(v)}>
            <span>v{v}</span>
            <small>{v === current ? (pl ? "Aktualna" : "Current") : (v === 13 ? (pl ? "Miasto" : "City") : (pl ? "Dom" : "House"))}</small>
          </button>
        ))}
        <button type="button" className={css.restore} onClick={() => {
          setCurrent(restore);
          select(restore);
        }}>
          <RotateCcw size={14} />{pl ? "Przywróć" : "Restore"} v{restore}
        </button>
      </div>
    </div>
  );
}

function Commerce({ pl, cue }: Props) {
  const [cart, setCart] = useState<number[]>();
  const counts = cart ?? [cue === 1 ? 2 : 1, 1];
  const prices = pl ? [59, 89] : [14, 21];
  const names = pl ? ["Etiopia Guji", "Kubek Kiln"] : ["Ethiopia Guji", "Kiln mug"];
  const money = (n: number) => pl ? `${n} zł` : `€${n}`;
  function adjust(index: number, amount: number) {
    setCart(counts.map((n, i) => i === index ? n + amount : n));
  }
  return (
    <div className={css.cart}>
      {[guji, mug].map((image, i) => (
        <div className={css.item} key={names[i]}>
          <Image src={image} alt="" width={52} height={52} unoptimized />
          <div>{names[i]}<small>{i ? "300 ml" : "250 g"} · {money(prices[i])}</small></div>
          <div className={css.quantity}>
            <button type="button" aria-label={`${pl ? "Odejmij" : "Decrease"} - ${names[i]}`}
              disabled={counts[i] === 1} onClick={() => adjust(i, -1)}><Minus size={14}/></button>
            <span key={counts[i]}>{counts[i]}</span>
            <button type="button" aria-label={`${pl ? "Dodaj" : "Increase"} - ${names[i]}`}
              disabled={counts[i] === 99} onClick={() => adjust(i, 1)}><Plus size={14}/></button>
          </div>
        </div>
      ))}
      <div className={css.total}>
        <ShoppingBag size={16}/> {pl ? "Razem" : "Total"}
        <output><span key={counts.join("-")}>{money(counts[0]*prices[0] + counts[1]*prices[1])}</span></output>
      </div>
    </div>
  );
}

function Forms({ pl, cue }: Props) {
  const [choice, setChoice] = useState<number>();
  const [message, setMessage] = useState<string>();
  const [sent, setSent] = useState(false);
  const topics = pl ? ["Oferta", "Współpraca", "Wsparcie"] : ["Quote", "Partnership", "Support"];
  const selected = choice ?? cue;
  const topic = topics[selected];
  const suggestions = pl
    ? ["Proszę o wycenę projektu.", "Zaprośmy architekta na spotkanie.", "Jak zmienić adres e-mail?"]
    : ["Could you send a quote?", "Can we schedule a meeting?", "How do I change my email?"];
  const body = message ?? suggestions[selected];
  return (
    <div className={css.form}>
      {sent ? (
        <div className={css.receipt} role="status">
          <Check size={18}/>{pl ? "Zgłoszenie testowe" : "Test submission"}
          <code>contact.topic = {topic}</code>
          <span>{body}</span>
        </div>
      ) : (
        <div className={css.fields}>
        <label data-cue={cue}>
          {pl ? "Temat wiadomości" : "Contact us about"}
          <span>
            <select value={topic} onChange={event => setChoice(event.target.selectedIndex)}>
              {topics.map(t => <option key={t}>{t}</option>)}
            </select>
            <ChevronDown size={16}/>
          </span>
        </label>
        <input aria-label={pl ? "Wiadomość testowa" : "Test message"} maxLength={100}
          value={body} onChange={event => setMessage(event.target.value)}
          placeholder={pl ? "Wiadomość" : "Message"} />
        </div>
      )}
      <button type="button" className={css.action} disabled={!body.trim()} onClick={() => setSent(!sent)}>
        {sent ? <RotateCcw size={15}/> : <Send size={15}/>}
        {sent ? (pl ? "Spróbuj ponownie" : "Try again") : (pl ? "Wyślij testowo" : "Simulate submission")}
      </button>
    </div>
  );
}

function Webhooks({ pl, cue }: Props) {
  const [request, setRequest] = useState<number>();
  const stage = request ?? cue;
  useEffect(() => {
    if (stage !== 1) return;
    const timer = window.setTimeout(() => setRequest(2), 850);
    return () => window.clearTimeout(timer);
  }, [stage]);
  return (
    <div className={css.console}>
      <code><b>POST</b> /hooks/articles</code>
      <code>{'{'}<br/>&nbsp; "slug": <em>"/journal/forma-13"</em><br/>{'}'}</code>
      <div>
        <code key={stage} role="status">{stage === 2 ? "← 200 OK" : stage === 1 ? "→ POST …" : (pl ? "Gotowe" : "Ready")}</code>
        <button type="button" disabled={stage === 1} onClick={() => setRequest(1)}>
          <RotateCcw size={14}/>{pl ? "Symuluj" : "Simulate"}
        </button>
      </div>
    </div>
  );
}

function Permissions({ pl, cue }: Props) {
  const people = [
    { name: "Maja Lis", initials: "ML", role: pl ? "Redaktorka" : "Editor" },
    { name: "Jan Nowak", initials: "JN", role: pl ? "Wydawca" : "Publisher" },
  ];
  const [selected, setSelected] = useState<number>();
  const [rights, setRights] = useState([[true, false], [true, true]]);
  const active = selected ?? (cue === 1 ? 1 : 0);
  const labels = pl ? ["Edycja treści", "Publikowanie"] : ["Edit content", "Publish pages"];
  return (
    <div className={css.rights}>
      <div className={css.people} role="group" aria-label={pl ? "Zespół" : "Team"}>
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
          aria-label={label + " - " + people[active].name} aria-checked={rights[active][i]}
          onClick={() => setRights(rows => rows.map((row, j) => j !== active ? row :
            row.map((value, k) => k === i ? !value : value)))}>
          {i === 0 ? <PenLine size={16}/> : <Globe2 size={16}/>}
          {label}<span/>
        </button>
      ))}
    </div>
  );
}

function Languages({ pl, cue }: Props) {
  const [language, setLanguage] = useState<string>();
  const locale = language ?? (pl ? ["PL","EN","PL"] : ["EN","DE","EN"])[cue];
  return (
    <>
      <div className={css.languages} role="group" aria-label={pl ? "Język strony" : "Page language"}>
        {["PL", "EN", "DE"].map(lang => (
          <button key={lang} type="button" aria-pressed={lang === locale}
            onClick={() => setLanguage(lang)}>{lang}</button>
        ))}
      </div>
      <div className={css.editorial}>
        <Image src={japan} alt="" fill unoptimized />
        <div key={locale} lang={locale.toLowerCase()}><small>{locale === "PL" ? "PRZEWODNIK" : locale === "DE" ? "REISEFÜHRER" : "TRAVEL GUIDE"} / 01</small>
          {locale === "PL" ? <>Japonia <i>o zmierzchu</i></> :
            locale === "DE" ? <>Japan <i>am Abend</i></> : <>Japan <i>at dusk</i></>}
        </div>
      </div>
    </>
  );
}

export const demos = {
  history: History, commerce: Commerce, forms: Forms, webhooks: Webhooks,
  permissions: Permissions, languages: Languages,
};

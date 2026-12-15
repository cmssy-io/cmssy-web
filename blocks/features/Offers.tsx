"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { mediaUrl } from "@cmssy/core";
import { ArrowRight, Check, FileText, Monitor, Database, Braces, ShoppingBag } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { ActionLink } from "@/components/action-link";
import type { Feature } from "./example-copy";
import type { featuresProps } from "./block";
import css from "./offers.module.css";

type Offer = BlockProps<typeof featuresProps>["content"]["offer"];

function Example({ service }: Pick<Feature, "service">) {
  if (!service?.kind) return null;
  const labels = service.labels?.split("\n") ?? [];
  const src = mediaUrl(service.image);
  return (
    <figure className={css.example}>
      <figcaption>{service.caption}</figcaption>
      {service.kind === "launch" ? (
        <div className={css.store}>
          {src && <Image src={src} width={180} height={130} unoptimized alt=""/>}
          <div><strong>{labels[0]}</strong><small>{labels[1]}</small></div>
          <ShoppingBag size={18}/>
        </div>
      ) : service.kind === "review" ? (
        <div className={css.review}>
          {[Monitor, Database, Braces].map((Icon, i) => (
            <span key={i}><Icon size={20}/>{labels[i]}<Check size={14}/></span>
          ))}
        </div>
      ) : (
        <div className={css.schedule}>
          {labels.slice(0, 3).map((label, i) => <div key={i}>{label}<span><i/></span></div>)}
        </div>
      )}
    </figure>
  );
}

export function Offers({ items, offer }: { items: Feature[]; offer?: Offer }) {
  const [selected, select] = useState(0);
  const index = items[selected] ? selected : 0;
  const item = items[index];
  const id = useId();
  if (!item) return null;
  function choose(i: number) {
    select(i);
    const value = items[i]?.service?.value;
    if (value && offer?.url?.startsWith("#")) {
      document.getElementById(offer.url.slice(1))?.dispatchEvent(
        new CustomEvent("cmssy:service", { detail: value }),
      );
    }
  }
  return (
    <div className={css.offers}>
      <div className={css.list}>
        {items.map((entry, i) => (
          <button type="button" key={i} aria-pressed={i === index} aria-controls={id} onClick={() => choose(i)}>
            <small>{String(i + 1).padStart(2, "0")}</small>
            <span>{entry.title}</span><ArrowRight/>
          </button>
        ))}
      </div>
      <div id={id} aria-live="polite" className={css.detail}>
        <div key={index}>
          <div className={css.stat}><FileText size={18}/>{item.stat}</div>
          <p>{item.description}</p>
          <Example service={item.service}/>
          <h3>{offer?.label}</h3>
          <ul>{item.deliverables?.split("\n").filter(Boolean).map((line, i) => (
            <li key={i}><Check size={18}/>{line}</li>
          ))}</ul>
        </div>
        {offer?.url && offer.action && <ActionLink onClick={() => choose(index)} label={offer.action} href={offer.url}/>}
      </div>
    </div>
  );
}

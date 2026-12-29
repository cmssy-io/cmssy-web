"use client";

import { useId, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDown, ArrowUpRight, Braces, Code2, FileCode2, Monitor, LoaderCircle, PencilLine } from "lucide-react";
import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { CmssyLink } from "@/components/cmssy-locale";
import type { demosProps } from "./block";
import type { DemoData } from "./catalog";
import { canPreview, demoStores } from "./preview";
import { ProductEditor } from "./ProductEditor";
import css from "./demos.module.css";

// HTML can paint before the click handler is attached. Hydration is the only transition.
const subscribe = () => () => {};

function StorePreview({ url, title, loading }: { url: string; title: string; loading?: string }) {
  const [pending, setPending] = useState(true);
  return (
    <div className={css.browser} aria-busy={pending}>
      {pending && <p role="status"><LoaderCircle className="motion-safe:animate-spin" size={20}/>{loading}</p>}
      <iframe src={url} title={title} onLoad={() => setPending(false)}
        referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin"/>
    </div>
  );
}

export default function Demos({ content: c, context, data }: BlockProps<typeof demosProps, DemoData>) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const section = useId();
  const [index, select] = useState(0);
  const [photo, setPhoto] = useState(0);
  const [choice, setChoice] = useState(0);
  const [preview, setPreview] = useState(false);
  const [editing, setEditing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const apps = c.apps ?? [];
  const app = apps[choice] ?? apps[0];
  const tiers = data?.tiers ?? (c.tiers ?? [])
    .filter(t => Number(t.count) > 0 && typeof t.price === "number" && t.price >= 0)
    .map(t => ({ count: Number(t.count), price: Math.round(Number(t.price) * 100) }))
    .sort((a,b) => a.count - b.count);
  const selected = tiers[index] ?? tiers[0];
  const photos = data?.photos.length ? data.photos : [mediaUrl(c.image)].filter((src): src is string => !!src);
  const activePhoto = photos[photo] ?? photos[0];
  const currency = c.currency?.trim().toUpperCase();
  const money = new Intl.NumberFormat(context?.locale.current, currency && /^[A-Z]{3}$/.test(currency)
    ? { style: "currency", currency }
    : { minimumFractionDigits: 2 });
  const discount = tiers[0]?.price && selected ? Math.round((1 - selected.price / tiers[0].price) * 100) : 0;
  const sku = data?.sku ?? c.sku;
  const title = data?.title ?? c.product;
  const stores = demoStores(apps);
  const pl = context?.locale.current === "pl";
  const product = sku && title && stores.length ? {
    sku, title: title.slice(0, 100), description: (data?.description ?? "").slice(0, 320),
  } : null;
  return (
    <section className={`container ${css.wrap}`}>
      <div className={css.hero}>
        <div>
          <div className={css.kicker}>{c.eyebrow}</div>
          <BlockHeading block="demos" content={c} context={context} fallback="h1" className={css.title}>
            {c.heading}
          </BlockHeading>
          <p className={css.lead}>{c.description}</p>
          <div className={css.ctas}>
            {product && <button type="button" ref={trigger} disabled={!ready} aria-busy={!ready} className={css.editProduct} aria-expanded={editing}
              onClick={() => setEditing(!editing)}>
              {ready ? <PencilLine size={17}/> : <LoaderCircle className="motion-safe:animate-spin" size={17}/>}
              {editing ? (pl ? "Zamknij edytor" : "Close editor") : (pl ? "Edytuj produkt" : "Edit product")}
            </button>}
            {app && c.tryIt && <a className={css.jump} href={`#${section}`}>{c.tryIt}<ArrowDown size={16}/></a>}
          </div>
        </div>
        <div className={css.sample}>
          {activePhoto && <div className={css.photo}>
            {activePhoto && <img key={activePhoto} src={activePhoto} alt={data?.title ?? c.product ?? ""}/>}
            <span>{sku}</span>
            {photos.length > 1 && <div role="group" aria-label={c.gallery} className={css.gallery}>
              {photos.map((src,i) => <button key={src} type="button" aria-pressed={src === activePhoto}
                aria-label={`${c.gallery} ${i+1}`} onClick={() => setPhoto(i)}><img src={src} alt=""/></button>)}
            </div>}
          </div>}
          <div className={css.control}>
            <div className={css.name}>
              <strong>{data?.title ?? c.product}</strong>
              {data?.available != null && <span>{c.stock} {data.available}</span>}
            </div>
            {!data && <small>{c.snapshot}</small>}
            {selected && <>
              <fieldset>
                <legend>{c.quantity}</legend>
                <div className={css.tiers}>
                  {tiers.map((t, i) => <button key={i} type="button" aria-pressed={t === selected}
                    onClick={() => select(i)}>{t.count}</button>)}
                </div>
              </fieldset>
              <dl aria-live="polite" aria-atomic="true">
                <div><dt>{c.unit}</dt><dd key={index}>{money.format(selected.price / 100)}</dd></div>
                {discount > 0 && <div className={css.discount}><dt>{c.savings}</dt><dd key={index}>{discount}%</dd></div>}
                <div><dt>{c.total}</dt><dd key={index}>{money.format(selected.count * selected.price / 100)}</dd></div>
              </dl>
            </>}
          </div>
        </div>
      </div>
      {editing && product && <ProductEditor key={sku + String(pl)} product={product} stores={stores} pl={pl}
        onClose={() => {
          setEditing(false);
          trigger.current?.focus();
        }}/>}
      {app && <div className={css.compare} id={section}>
        <h2>{c.compare}</h2>
        <div className={css.switcher} role="group" aria-label={c.compare}>
          {apps.map((item, i) => <button key={i} type="button" aria-pressed={app === item}
            onClick={() => setChoice(i)}>{item.title}</button>)}
        </div>
        <div className={css.workspace}>
          <div className={css.app} key={app.title}>
            <h3>{app.title}</h3>
            <p>{app.description}</p>
            <div className={css.actions}>
              {app.url && <CmssyLink href={app.url} className={css.go}>{c.open}<ArrowUpRight size={17}/></CmssyLink>}
              {app.repo && <CmssyLink href={app.repo}><Code2 size={17}/>{c.source}</CmssyLink>}
            </div>
          </div>
          <div className={css.editor}>
            {canPreview(app.url) && c.view && c.code && <div className={css.modes}>
              <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}><Braces size={16}/>{c.code}</button>
              <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}><Monitor size={16}/>{c.view}</button>
            </div>}
            {preview && app.url && canPreview(app.url) && c.view && c.code ?
              <StorePreview key={app.url} url={app.url} title={c.view + " · " + app.title} loading={c.loading}/> : <>
            {app.snippet && <div key={app.path} className={css.file}>
              <div><FileCode2 size={16}/>{app.path}</div>
              <pre><code>{app.snippet}</code></pre>
            </div>}
            {data && <div className={css.response}>
              <div><Braces size={16}/>{c.api}</div>
              <pre><code>{'{\n  "sku": '}<em>{JSON.stringify(sku)}</em>{',\n  "price": '}<b>{tiers[0].price / 100}</b>{',\n  "priceTiers": [\n'}
                {tiers.slice(1).map(t => <span key={t.count} data-active={t === selected}>{'    { "minQty": '}<b>{t.count}</b>{', "price": '}<b>{t.price}</b>{t === tiers[tiers.length - 1] ? ' }' : ' },'}{'\n'}</span>)}
                {'  ]\n}'}</code></pre>
              <small>{c.units}</small>
            </div>}
            </>}
          </div>
        </div>
      </div>}
    </section>
  );
}

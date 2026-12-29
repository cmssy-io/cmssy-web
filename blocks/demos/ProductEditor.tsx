"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PencilLine, RotateCcw, X } from "lucide-react";
import { LivePreview } from "./LivePreview";
import type { ProductCopy, Store } from "./preview";
import css from "./product-editor.module.css";

type Props = {
  product: ProductCopy;
  stores: Store[];
  pl: boolean;
  onClose: () => void;
};

export function ProductEditor({ product, stores, pl, onClose }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [title, setTitle] = useState(product.title);
  const [description, setDescription] = useState(product.description);
  const [active, select] = useState(0);
  const hint = useId();
  const draft = { sku: product.sku, title: title.trim() || product.title, description };
  const changed = title !== product.title || description !== product.description;

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <section className={css.panel} aria-labelledby={hint + "-heading"}>
      <div className={css.toolbar}>
        <h2 tabIndex={-1} ref={heading} id={hint + "-heading"}>
          <PencilLine size={20}/>{pl ? "Edytor Cmssy" : "Cmssy editor"}
        </h2>
        <button type="button" disabled={!changed}
          onClick={() => { setTitle(product.title); setDescription(product.description); }}>
          <RotateCcw size={16}/>{pl ? "Przywróć" : "Reset"}
        </button>
        <button type="button" onClick={onClose} aria-label={pl ? "Zamknij i odrzuć zmiany" : "Close and discard changes"}>
          <X size={20}/>
        </button>
      </div>
      <p className={css.note}>{pl
        ? "Zmień treść i porównaj sklepy. Zmiany widzisz tylko Ty, do zamknięcia edytora lub odświeżenia strony."
        : "Only you see your edits. Closing the editor or reloading the page discards them."}</p>
      <div className={`ph-no-capture ${css.fields}`}>
        <label>{pl ? "Nazwa produktu" : "Product name"}
          <input value={title} onChange={event => setTitle(event.target.value)} maxLength={100}
            placeholder={product.title} aria-describedby={title.trim() ? undefined : hint} />
          {!title.trim() && <small id={hint}>{pl ? "Podgląd używa oryginalnej nazwy." : "Showing the original name."}</small>}
        </label>
        <label>{pl ? "Opis produktu" : "Product description"}
          <textarea value={description} onChange={event => setDescription(event.target.value)} maxLength={320} rows={2}/>
        </label>
      </div>
      <div className={css.tabs} role="group" aria-label={pl ? "Wybierz sklep" : "Select storefront"}>
        {stores.map((store, i) => <button key={store.url} type="button" aria-pressed={i === active}
          onClick={() => select(i)}>{store.title}</button>)}
      </div>
      <div className={css.grid}>
        {stores.map((store, i) => <div data-active={i === active} key={store.url}>
          <LivePreview store={store} draft={draft} pl={pl} />
        </div>)}
      </div>
    </section>
  );
}

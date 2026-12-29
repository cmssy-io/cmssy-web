"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { ProductCopy, Store } from "./preview";
import css from "./product-editor.module.css";

type Props = {
  store: Store;
  draft: ProductCopy;
  pl: boolean;
};

export function LivePreview({ store, draft, pl }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState<"connecting" | "live" | "offline">("connecting");
  const [height, setHeight] = useState(400);
  const origin = new URL(store.url).origin;

  useEffect(() => {
    const timeout = window.setTimeout(() => setStatus("offline"), 18000);
    function receive(event: MessageEvent) {
      const target = frame.current?.contentWindow;
      if (!target || event.source !== target || event.origin !== origin || event.data?.sku !== draft.sku) return;
      if (event.data.type === "cmssy:demo:applied") {
        window.clearTimeout(timeout);
        const size = event.data.height;
        if (Number.isFinite(size) && size > 0) setHeight(Math.min(size + 2, 10000));
        setStatus("live");
      }
    }
    window.addEventListener("message", receive);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("message", receive);
    };
  }, [origin, attempt, draft.sku]);

  useEffect(() => {
    // Either document can hydrate first. Send the latest copy on both edges.
    function send() {
      frame.current?.contentWindow?.postMessage({ type: "cmssy:demo:copy", ...draft }, origin);
    }
    function ready(event: MessageEvent) {
      if (event.source === frame.current?.contentWindow && event.origin === origin &&
        event.data?.sku === draft.sku && event.data.type === "cmssy:demo:ready") send();
    }
    window.addEventListener("message", ready);
    if (status === "live") send();
    return () => window.removeEventListener("message", ready);
  }, [origin, draft, attempt, status]);

  return (
    <div className={css.preview}>
      <div className={css.bar}>
        <strong>{store.title}</strong>
        <span role="status" data-state={status}>
          {status === "live" ? (pl ? "Na żywo" : "Live") : status === "offline"
            ? (pl ? "Brak połączenia" : "Offline") : (pl ? "Łączenie" : "Connecting")}
        </span>
      </div>
      <div className={css.viewport}>
        <iframe key={attempt} ref={frame} src={store.url} height={height}
          onLoad={() => frame.current?.contentWindow?.postMessage({ type: "cmssy:demo:copy", ...draft }, origin)} title={(pl ? "Podgląd" : "Preview") + " · " + store.title}
          referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin" inert />
        {status !== "live" && <div className={css.overlay}>
          {status === "offline"
            ? <button type="button" onClick={() => { setStatus("connecting"); retry(n => n + 1); }}>
                <RotateCcw size={15}/>{pl ? "Spróbuj ponownie" : "Retry preview"}
              </button>
            : <div className={css.skeleton}/>}
        </div>}
      </div>
    </div>
  );
}

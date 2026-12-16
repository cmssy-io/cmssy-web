"use client";

import { useEffect, useState } from "react";
import type { DocsSearchBody } from "./docs-search-rank";

type BodyIndex = Map<string, string>;

export const EMPTY_BODIES: BodyIndex = new Map();

const inFlight = new Map<string, Promise<BodyIndex>>();

function fetchBodyIndex(locale: string | undefined): Promise<BodyIndex> {
  const key = locale ?? "";
  const started = inFlight.get(key);
  if (started) return started;

  const url = locale
    ? `/api/docs-search?locale=${encodeURIComponent(locale)}`
    : "/api/docs-search";

  const request = fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json();
    })
    .then((payload: { entries?: DocsSearchBody[] } | null) =>
      payload?.entries
        ? new Map(payload.entries.map((entry) => [entry.slug, entry.body]))
        : EMPTY_BODIES,
    )
    .catch((error) => {
      console.error("[cmssy-web] docs search index unavailable", error);
      inFlight.delete(key);
      return EMPTY_BODIES;
    });

  inFlight.set(key, request);
  return request;
}

export function useBodyIndex(open: boolean, locale: string | undefined) {
  const [loaded, setLoaded] = useState<{ locale?: string; index: BodyIndex }>();

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetchBodyIndex(locale).then((index) => {
      if (!cancelled) setLoaded({ locale, index });
    });
    return () => {
      cancelled = true;
    };
  }, [open, locale]);

  return loaded?.locale === locale ? loaded?.index : undefined;
}

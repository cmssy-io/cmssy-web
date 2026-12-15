"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { trapModal } from "@/lib/modal-focus";
import { useRouter } from "next/navigation";
import { CornerDownLeft, LoaderCircle, Search, X } from "lucide-react";
import { useCmssyLocale } from "@/components/cmssy-locale";
import { localizeHref } from "@cmssy/core";
import type { DocsUi } from "@/lib/docs-ui";
import {
  rankMatches,
  type DocsSearchBody,
  type DocsSearchHit,
  type DocsSearchItem,
} from "@/lib/docs-search-rank";

export const DOCS_SEARCH_EVENT = "cmssy:docs-search";

export type { DocsSearchItem } from "@/lib/docs-search-rank";

type BodyIndex = Map<string, string>;

const EMPTY_BODIES: BodyIndex = new Map();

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

function useBodyIndex(open: boolean, locale: string | undefined) {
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

/**
 * Search over the section's own pages. The index is the nav the CMS already
 * gave us - title, section and description per page - so a page published
 * today is searchable today, with nothing to reindex.
 */
export function DocsSearch({
  items,
  areas,
  label,
  ui,
  compact = false,
}: {
  items: DocsSearchItem[];
  areas: { slug: string }[];
  /** The section's own name, for the dialog's accessible name. */
  label: string;
  ui: DocsUi;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const router = useRouter();
  const locale = useCmssyLocale();
  const bodies = useBodyIndex(open, locale?.current);
  const matches = useMemo<DocsSearchHit[]>(
    () => query.trim()
      ? rankMatches(items, bodies ?? EMPTY_BODIES, query)
      : items.filter(item => areas.some(area => area.slug === item.slug)),
    [items, areas, bodies, query],
  );

  const go = useCallback(
    (slug: string) => {
      setOpen(false);
      setActive(0);
      setQuery("");
      router.push(locale ? localizeHref(slug, locale) : slug);
    },
    [locale, router],
  );

  // The hero's search field (a CMS flag on the docs-hero block) opens the same
  // palette, so there is one index and one behaviour.
  useEffect(() => {
    const openSearch = () => setOpen(true);
    document.addEventListener(DOCS_SEARCH_EVENT, openSearch);
    return () => document.removeEventListener(DOCS_SEARCH_EVENT, openSearch);
  }, []);

  // "/" opens it the way every docs site does; Escape closes it.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (
        !open &&
        !typing && !document.querySelector("dialog[open]") &&
        (event.key === "/" ||
          (event.key === "k" && (event.metaKey || event.ctrlKey)))
      ) {
        event.preventDefault();
        setOpen(true);
      }
      if (open && event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    return trapModal(dialogRef.current, inputRef.current);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({block:"nearest"});
  }, [open, listId, active, query]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={ui.searchPlaceholder ?? label}
        className={
          compact
            ? "flex h-8 items-center gap-2 rounded-md border border-border bg-card px-2.5 text-left text-[13px] text-muted-foreground transition-colors hover:border-elektryk hover:text-foreground"
            : "flex w-full items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
        }
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className={compact ? "hidden truncate sm:inline" : "truncate"}>
          {ui.searchPlaceholder}
        </span>
        <kbd
          aria-hidden="true"
          className="ml-auto hidden rounded border border-border px-1.5 font-mono text-micro sm:block"
        >
          /
        </kbd>
      </button>

      {open &&
        createPortal(
          <div className="docs-shell fixed inset-0 z-[100] flex items-start justify-center p-2 pt-3 sm:p-4 sm:pt-[12vh]">
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => setOpen(false)}
              className="absolute inset-0 h-full w-full cursor-default bg-black/50 backdrop-blur-sm"
            />
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={label}
              tabIndex={-1}
              className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
            >
              <div className="flex items-center gap-3 border-b border-border px-4">
                <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                  ref={inputRef}
                  data-docs-search-input
                  role="combobox"
                  aria-label={ui.searchPlaceholder ?? label}
                  aria-autocomplete="list"
                  aria-expanded={true}
                  aria-controls={listId}
                  aria-activedescendant={
                    matches[active] ? `${listId}-${active}` : undefined
                  }
                  value={query}
                  onChange={(event) => { setActive(0); setQuery(event.target.value); }}
                  onKeyDown={(event) => {
                    if (!matches.length || event.nativeEvent.isComposing) return;
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setActive((i) => Math.min(i + 1, matches.length - 1));
                    }
                    if (event.key === "ArrowUp") {
                      event.preventDefault();
                      setActive((i) => Math.max(i - 1, 0));
                    }
                    if (event.key === "Enter" && matches[active]) {
                      go(matches[active].slug);
                    }
                  }}
                  placeholder={ui.searchPlaceholder}
                  className="min-w-0 flex-1 bg-transparent py-4 text-base outline-none placeholder:text-muted-foreground"
                />
                <button type="button" className="grid size-9 place-items-center rounded-lg hover:bg-muted"
                  aria-label={ui.searchClose ?? label} onClick={() => setOpen(false)}>
                  <X size={18} aria-hidden/>
                </button>
              </div>

                <ul
                  id={listId}
                  role="listbox"
                  aria-busy={!!query.trim() && !bodies}
                  aria-label={label}
                  className="max-h-[min(60dvh,33rem)] overflow-y-auto overscroll-contain p-2"
                >
                  {matches.length === 0 && !bodies && query.trim() && (
                    <li role="presentation" className="grid place-items-center py-6">
                      <LoaderCircle aria-hidden className="size-5 motion-safe:animate-spin" />
                    </li>
                  )}
                  {matches.length === 0 && bodies && ui.searchEmpty && (
                    <li
                      role="presentation"
                      className="px-4 py-6 text-center text-sm text-muted-foreground"
                    >
                      {ui.searchEmpty}
                    </li>
                  )}
                  {matches.map((item, i) => {
                    const current = i === active;
                    const secondary = current
                      ? "text-foreground/80"
                      : "text-muted-foreground";
                    return (
                      <li
                        key={item.slug}
                        id={`${listId}-${i}`}
                        role="option"
                        aria-selected={current}
                        onMouseMove={() => setActive(i)}
                        onClick={() => go(item.slug)}
                        className={`relative flex cursor-pointer flex-col items-start gap-1 rounded-xl pl-4 pr-11 py-3 text-left [overflow-wrap:anywhere] ${
                          current ? "bg-primary/10" : ""
                        }`}
                      >
                        {current && <CornerDownLeft size={16} aria-hidden className="absolute right-4 top-4 text-primary"/>}
                        <span className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-heading font-semibold text-foreground">{item.label}</span>
                          {item.label !== item.section && <span className="text-xs text-primary">{item.section}</span>}
                        </span>
                        {(item.snippet || item.description) && (
                          <span className={`line-clamp-2 text-sm ${secondary}`}>{item.snippet || item.description}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

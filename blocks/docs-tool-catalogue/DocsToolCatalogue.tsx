"use client";

import { useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Copy, Search, SlidersHorizontal, X } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { Container } from "../../components/container";
import type { docsToolCatalogueProps } from "./block";
import { catalogueRows, filterRows } from "./rows";
import css from "./catalogue.module.css";

export default function DocsToolCatalogue({ content: c }: BlockProps<typeof docsToolCatalogueProps>) {
  const [query, setQuery] = useState("");
  const [permission, setPermission] = useState("");
  const [feedback, setFeedback] = useState<{name: string; ok: boolean}>();
  const top = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const rows = useMemo(() => catalogueRows(c.tools), [c.tools]);
  const scopes = useMemo(() => Array.from(new Set(rows.flatMap(row =>
    row.permission.split(/,\s*/).filter(Boolean)))).sort(), [rows]);
  const matches = useMemo(() => filterRows(rows, query, permission), [rows, query, permission]);
  if (!rows.length) return null;

  function filter(text: string, scope: string) {
    if (top.current && top.current.getBoundingClientRect().top < 0) {
      top.current.scrollIntoView({ block: "start", behavior: "instant" });
    }
    setQuery(text);
    setPermission(scope);
  }

  async function copy(name: string) {
    try {
      await navigator.clipboard.writeText(name);
      setFeedback({name, ok: true});
    } catch {
      setFeedback({name, ok: false});
    }
  }

  return (
    <Container as="section" className={css.catalogue}>
      <div id="tools" className={css.start} ref={top}>
        {c.title && <h2>{c.title}</h2>}
        {c.description && <p>{c.description}</p>}
      </div>
      <div className={css.controls}>
        {c.searchLabel && <label className={css.field}>
          <Search size={17} aria-hidden="true"/>
          <input type="search" ref={input} value={query} placeholder={c.searchLabel}
            aria-label={c.searchLabel} onChange={e => filter(e.target.value, permission)}/>
        </label>}
        {c.allLabel && <label className={css.field}>
          <SlidersHorizontal size={16} aria-hidden="true"/>
          <select aria-label={c.permissionHeader} value={permission}
            onChange={e => filter(query, e.target.value)}>
            <option value="">{c.allLabel}</option>
            {c.noPermissionLabel && <option value="-">{c.noPermissionLabel}</option>}
            {scopes.map(scope => <option key={scope}>{scope}</option>)}
          </select>
        </label>}
        <output>{matches.length} / {rows.length}</output>
      </div>
      {(query || permission) && c.resetLabel && <button className={css.reset} type="button"
        onClick={() => { filter("", ""); input.current?.focus(); }}>
        <X size={15}/>{c.resetLabel}
      </button>}
      {!matches.length && <p role="status">{c.emptyLabel}</p>}
      <ul className={css.list}>
        {matches.map(row => {
          const message = feedback?.name === row.name ? (feedback.ok ? c.copiedLabel : c.manualLabel) : "";
          const Icon = message && feedback?.ok ? Check : Copy;
          const summary = <><span className="sr-only">{c.purposeHeader} </span>{row.summary}</>;
          return (
            <li key={row.name}>
              <div className={css.head}>
                <code><span className="sr-only">{c.toolHeader} </span>{row.name}</code>
                {c.copyLabel && <button type="button" className={css.copy}
                  onClick={() => copy(row.name)} onBlur={() => setFeedback(undefined)}
                  aria-label={c.copyLabel + " " + row.name} title={c.copyLabel}>
                  <Icon size={15}/>
                  <span role="status">{message}</span>
                </button>}
                <div className={css.permission}>
                  <span className="sr-only">{c.permissionHeader} </span>
                  {row.permission ? row.permission.split(/,\s*/).map(scope => (
                    <code key={scope}>{scope}</code>
                  )) : c.noPermissionLabel}
                </div>
              </div>
              {row.details ? <details>
                <summary>{summary}<ChevronDown size={18}/></summary>
                <p>{row.details}</p>
              </details> : <p>{summary}</p>}
            </li>
          );
        })}
      </ul>
      {c.note && <p className={css.note}>{c.note}</p>}
    </Container>
  );
}

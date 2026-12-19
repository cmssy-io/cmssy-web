"use client";

import { useRef, useState } from "react";
import { ArrowDownRight, Info, Search, X } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { Container } from "../../components/container";
import { limitGroups, unitFor, wordFor, type PublishedLimits } from "@/lib/limits";
import type { docsRateLimitsProps } from "./block";
import { filterLimits } from "./filter";
import css from "./limits.module.css";

export default function DocsRateLimits({
  content: c,
  context,
  data,
}: BlockProps<typeof docsRateLimitsProps, { published?: PublishedLimits | null }>) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const start = useRef<HTMLDivElement>(null);
  const published = data?.published;
  const families = limitGroups(published ?? null, c.groups);
  if (!published || !families.length) return null;

  const rules = new Intl.PluralRules(context?.locale.current ?? "en");
  const label = (key: string) => wordFor(c.vocabulary, key);
  const scopes = Array.from(new Set(published.protection.map(limit => limit.scope)));
  const matches = filterLimits(families, c.vocabulary, query, scope);
  const count = matches.reduce((sum, group) => sum + group.limits.length, 0);

  function filter(text: string, value: string) {
    if (start.current && start.current.getBoundingClientRect().top < 0) {
      start.current.scrollIntoView({ block: "start", behavior: "instant" });
    }
    setQuery(text);
    setScope(value);
  }

  return (
    <Container as="section" className={css.root}>
      <div id="limits" ref={start} className={css.start}>
        {c.title && <h2>{c.title}</h2>}
        {c.description && <p>{c.description}</p>}
      </div>
      {(c.searchLabel || c.allLabel) && <div className={css.controls}>
        {c.searchLabel && <label>
          <Search size={17} aria-hidden="true"/>
          <input ref={search} type="search" aria-label={c.searchLabel} placeholder={c.searchLabel}
            value={query} onChange={e => filter(e.target.value, scope)}/>
        </label>}
        {c.allLabel && <select aria-label={c.scopeHeader} value={scope}
          onChange={e => filter(query, e.target.value)}>
          <option value="">{c.allLabel}</option>
          {scopes.map(key => <option value={key} key={key}>{label(key)}</option>)}
        </select>}
        <output>{count} / {published.protection.length}</output>
      </div>}
      {(query || scope) && c.resetLabel && <button className={css.reset} type="button"
        onClick={() => { filter("", ""); search.current?.focus(); }}>
        <X size={15}/>{c.resetLabel}
      </button>}
      {matches.length === 0 && <p role="status">{c.emptyLabel}</p>}
      <div className={css.index}>
        {matches.map(group => <a key={group.key} href={"#" + group.key + "-limits"}>
          {group.label}<span>{group.limits.length}</span><ArrowDownRight size={16}/>
        </a>)}
      </div>
      {matches.map(family => (
        <section key={family.key} className={css.group}>
          <h3 id={family.key + "-limits"}>{family.label}</h3>
          {family.description && <p>{family.description}</p>}
          <table aria-labelledby={family.key + "-limits"}>
            <thead>
              <tr>
                <th scope="col">{c.resourceHeader}</th>
                <th scope="col">{c.scopeHeader}</th>
                <th scope="col">{c.limitHeader}</th>
              </tr>
            </thead>
            <tbody>
              {family.limits.map(limit => (
                <tr key={limit.name}>
                  <th scope="row">{label(limit.resource)}</th>
                  <td data-label={c.scopeHeader}>{label(limit.scope)}</td>
                  <td data-label={c.limitHeader}>
                    <span><b>{limit.value.toLocaleString(context?.locale.current)}</b>{" "}
                    {unitFor(c.vocabulary, limit.unit, limit.value, rules)} / {label(limit.window)}</span>
                    {limit.configurable && c.adjustableLabel && <small>{c.adjustableLabel}</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      {c.caveat && <aside className={css.note}><Info size={18}/>{c.caveat}</aside>}
    </Container>
  );
}

# Translation: locales and workflow

Writing rules: [style-guide.md](style-guide.md) §9-10. Locale forms of every term: [terms.md](terms.md).

## 1. How locales work

- **Locales:** `en` (default, no URL prefix), `pl`, `de`, `fr`, `es`. Every docs page answers at `/pl|de|fr|es/docs/...`. The set comes from the workspace's site config at runtime (`services/site.ts` `resolveSiteLocales()`), so adding a locale is a workspace setting, not a deploy.
- **Storage:** every field holds one value per locale on the same page (`content.pl.title`). There is no separate translated page.
- **Fallback:** a missing value falls back to the default locale, then to any value that exists (`pickLocalizedValue`, `lib/docs-nav.ts`). A half-translated page mixes languages silently, so a missing locale value counts as a bug.
- **Twins:** `.md` twins and `llms-full.txt` are English only.

## 2. The rule: write natively

Every locale is written as a native developer would write it, from the EN facts, not translated sentence by sentence. The goal is that a human wrote it.

Stay in English in every locale, inflected the way native developers do:
- cmssy concepts: workspace, block, block instance, layout region, page type, model, record, draft, publish, loader, block manifest, block registry
- technical: webhook, API token, Delivery API, MCP, SDK, CLI, proxy, cache, deploy
- code and names: tool, field and event names, cmssy, Next.js, Astro, React Router, Claude Code

Actions are local verbs: "po opublikowaniu strony", "wdrożysz aplikację", not "po publish" or "robi deploy". Never force an English word into a grammatical slot where a native writer would not use it.

Admin UI labels in pl/de/fr/es use the labels the localized admin panel shows, taken from cmssy `apps/frontend/messages/<locale>.json` (pl: **Strony**, **Warstwy**, **Bloki**). In `en` they are the English panel labels.

Formality: `pl` "ty" (lowercase ty/twój/ci/cię), `de` "du", `fr` "vous", `es` "tú".

## 3. Workflow

| # | Step | Tool |
|---|---|---|
| 1 | Write or fix the English page. English is the only source of truth. Never edit facts in a translation first. | `patch_block_content` / `update_block_content`, draft |
| 2 | Self-lint EN against the style guide: slop list, fence tags, ` - ` splices, title of at least 2 words. | read the draft |
| 3 | Rewrite pl, de, fr, es natively in the **same draft**, before publish. All locales go live in one publish, so EN is never new while PL is stale. | same tools, per locale |
| 4 | Parity check (below). Fix before publish. | `get_page`, then `pnpm check:docs` after publish |
| 5 | Publish once, for all locales. | `publish_page`, only with owner OK |

When a locale has no reviewer and the task does not ask for it, leave the field empty rather than filling it with unreviewed machine output.

### Parity check

For each page, compare every locale with `en`. Fail on any difference:

- the same number of blocks, steps, headings, tables, figures and fences
- code fences byte-identical across locales; prose comments are the only exception
- the same link targets, with the locale prefix swapped in
- the same heading ids (slugs stay English, so anchors survive)
- every field filled in every enabled locale (no silent fallback)
- every image has alt text in the locale
- no forbidden term for that locale ([terms.md](terms.md))

`pnpm check:docs` checks heading ids, heading count and code block count on the live site for every page and locale. It cannot detect a field that falls back to EN, because the fallback has the same structure as en; check every locale field in `get_page` yourself.

### Staleness

cmssy has no "translation out of date" flag. Rewriting all locales in the same draft is the only control.

## 4. What never gets translated

- code, commands, flags, file paths, package names, environment variables, URLs, heading ids
- API, GraphQL, MCP tool and event names: `get_site_setup`, `content.changed`, `publish_page`
- field and config keys: `layoutRegions`, `localized: false`
- `cmssy`, Next.js, Astro, React Router, MCP, Claude Code
- strings the app prints, quoted as-is (*Nothing published yet*)

Translate: prose, headings, lead and `seoDescription`, alt text, captions, table text, word-only tab labels, agent prompts (they are prose) and prose code comments.

## 5. Polish verbs and phrasing

Concept nouns follow [terms.md](terms.md). These are the verbs and phrases that went wrong before:

| en | pl | Never |
|---|---|---|
| publish | opublikować | wypuścić, puścić na produkcję |
| deploy | wdrożyć | zdeployować |
| your app | twoja aplikacja | twój frontend |
| editor / dashboard | edytor / panel | admin |
| wire, set up | podłączyć, skonfigurować | okablować |
| push (manifest) | przesłać | wypchnąć |
| run a query | wykonać zapytanie | odpalić |
| setup card | karta konfiguracji | karta setupu |
| Note / Warning (callout labels) | Informacja / Uwaga | Notka, Tip |

Where "workspace" would need an awkward case, rephrase the sentence.

---
name: cmssy-docs
description: Use for any change to the public cmssy docs (www.cmssy.com/docs, any locale) - writing, fixing, translating or restructuring a /docs page, its SEO fields, or its screenshots - and for any code change in cmssy, cmssy-sdk or cmssy-mcp that changes documented behaviour (MCP tools, webhook events, CLI, init templates, env vars, SDK exports, limits, permissions, admin UI labels).
---

# Changing the public cmssy docs

The docs are CMS content, not files in this repo: prod workspace `cmssy`, pages under `/docs`, five locales `en`, `pl`, `de`, `fr`, `es`. This repo (cmssy-web) only renders them: HTML at `https://www.cmssy.com/<locale>/docs/...`, English Markdown twins at `/docs/<path>.md` and `/llms-full.txt`. Edit through the cmssy MCP tools (`mcp__cmssy__*`).

The internal wiki (`cmssy/internal-docs`) is a different thing with its own skill. Never mix the two.

## When to use

- Any edit to a `/docs` page: body, title, lead, SEO fields, images, a new or removed page.
- A code change in cmssy, cmssy-sdk or cmssy-mcp that changes what a page says. Find the page in the map below and update it in the same piece of work.
- `pnpm check:docs` or the weekly "Public docs drifted from code" issue reports drift.

## References

- [references/style-guide.md](references/style-guide.md): voice, slop list, page anatomy, headings, code fences, single source of facts, terminology.
- [references/translation.md](references/translation.md): locale model, native-writing rule, workflow, parity, never-translate list.
- [references/terms.md](references/terms.md): every concept term per locale and the forbidden forms.

Read all three before the first edit of a session.

## Per-page procedure

1. **Read the draft fresh.** `get_page` by id (slug if the id is unknown). All blocks, all locales. Never work from memory or the live site; the draft can be ahead of it.
2. **Facts from code, EN first.** Check every claim, number, env var, command, label, tool and event name against the source, with the repo path in your notes:
   - backend, permissions, limits: `cmssy` `apps/backend/src/...` (`git -C ../cmssy show origin/develop:<path>`)
   - admin UI labels: `cmssy` `apps/frontend/messages/{en,pl,de,fr,es}.json`
   - SDK, CLI, init templates: `cmssy-sdk` `packages/*` (origin/main) and the published `@cmssy/*` on npm
   - MCP tools: `cmssy-mcp` `src/server.ts` (`toolCatalogue`) and `@cmssy/ai-tools`
   - webhook events: `@cmssy/types` `dist/integrations.js` (`*WebhookEventValues`)
3. **Write EN** as a draft with `patch_block_content` (or `update_block_content`), following the style guide.
4. **Heading ids.** Every h2/h3 has an explicit `id` = github slug of the EN heading. Keep ids of surviving sections. If you rename or remove an id another page links to, fix that link or keep the old id.
5. **Native locales.** Rewrite pl, de, fr, es from the new EN in the same draft, natively (translation.md §2, terms.md). Every field filled; a fallback to EN is a bug.
6. **Parity.** Same blocks, steps, headings and ids, tables, figures and code fences in every locale; fences byte-identical except prose comments; same link targets with the locale prefix swapped; localized alt text.
7. **SEO fields** (`update_page_settings`, goes live at once): `displayName` = the h1 in that locale; `seoTitle` = `<title> - cmssy docs`, about 60 chars; `seoDescription` = the lead, 120-160 chars, native, no ` - ` splice. Change them only when the task allows it.
8. **Publish** with `publish_page`, once, for all locales.
9. **Live check.** Fetch the live `en` and `pl` URL once, then run `pnpm check:docs` in cmssy-web. Fix anything it reports on the pages you touched.

## Hard rules

- **Never `take_over_page_lock`.** If a write is refused because another editor holds the page, wait about 40 s, retry once, then skip the page and report it.
- **Publishing needs the owner's OK** (`publish_page`, `update_page_settings`, `revert_to_published`, `unpublish_page`, `delete_page`), unless the task says publishing is approved. Without it, leave drafts and report what waits.
- **No personal data in screenshots or clips**: no real names, emails, avatars, tokens, org or workspace slugs of real customers. Use a demo workspace. Never copy a secret or a `cs_` token into a page.
- **Never invent a fact.** If the code does not settle it, say so in the report and leave the sentence as it was.
- **Keep existing images and clips** unless the task is about them; move them with their section.
- Do not restructure a page beyond the task. One fact has one home page (style guide §8); link to it, never copy it.

## Code change -> docs page

| Code area | Docs page(s) |
|---|---|
| cmssy-mcp `src/server.ts`, `@cmssy/ai-tools` tools (new, renamed, removed, permission, description) | `/docs/api/mcp-tools` (regenerate with `pnpm catalogue` in cmssy-mcp), `/docs/api/mcp`, any page naming the tool |
| cmssy-mcp `src/cli-flags.ts`, `src/hosted-server.ts`, `src/site-setup.ts` | `/docs/api/mcp`, `/docs/start/installation` |
| backend `apps/backend/src/models/webhook.ts`, `services/webhook*.ts`, `@cmssy/types` webhook values | `/docs/api/webhook-events` (event list, permissions), `/docs/api/webhooks` (retries, delivery) |
| cmssy-sdk `packages/core/src/verify-webhook.ts`, `packages/next/src/create-revalidate-route.ts` | `/docs/api/webhooks`, `/docs/start/first-block` |
| cmssy-sdk `packages/cli/src/*` (commands, flags, checks) | `/docs/api/cli`, `/docs/start/quickstart` |
| cmssy-sdk `packages/cli/assets/init/**` (files written, `env.example`) | `/docs/start/installation`, `/docs/start/env`, `/docs/api/cli#init`, `/docs/start/quickstart` |
| any `CMSSY_*` variable read by SDK, CLI or MCP | `/docs/start/env` (its one home) |
| cmssy-sdk `packages/core/src/fields.ts`, `manifest.ts` | `/docs/blocks/fields`, `/docs/blocks/define` |
| cmssy-sdk loaders, `packages/next/src/create-block-data-route.ts` | `/docs/blocks/loaders` |
| cmssy-sdk `packages/core/src/layout.ts` | `/docs/rendering/layout-regions` |
| cmssy-sdk `edit-token.ts`, `packages/next/src/create-draft-route.ts` | `/docs/rendering/draft-preview` |
| cmssy-sdk `locale.ts`, `seo-paths.ts` | `/docs/rendering/i18n`, `/docs/rendering/seo` |
| cmssy-sdk `testing.ts` | `/docs/blocks/testing` |
| cmssy-sdk `packages/cli/src/types-command.ts`, `model-types.ts` | `/docs/api/types` |
| cmssy-sdk public exports, renamed or removed (any package) | every page importing it (`pnpm check:docs` names them), `/docs/api/versioning` |
| backend `lib/rate-limiter.ts`, `models/delivery-server-limits.ts` | `/docs/api/rate-limits` (its one home) |
| backend `models/plan-limits.ts`, `models/limits.ts` | `/docs/editor/limits` |
| backend `graphql/workspace-permission.ts`, frontend `src/lib/permissions.ts` | `/docs/auth/roles`, permission notes on `/docs/api/webhook-events` and `/docs/api/mcp-tools` |
| backend `models/api-token.ts`, `resolvers/api-token.ts` | `/docs/auth/api-tokens` |
| backend SSO (`resolvers/organization-sso.ts`, `lib/sso-domain-rules.ts`) | `/docs/auth/sso` |
| backend audit log models and resolvers | `/docs/auth/audit-log` |
| backend `lib/media-signing.ts`, media models | `/docs/content/private-media`, `/docs/content/media` |
| backend page history (`lib/page-history-*.ts`), presence, notifications | `/docs/editor/history`, `/docs/editor/presence`, `/docs/editor/notifications` |
| backend models, records, import and bulk actions | `/docs/content/data-models`, `/docs/content/import-and-bulk-actions`, `/docs/api/writing-data` |
| backend commerce, price lists, sales channels | `/docs/content/commerce`, `/docs/content/price-lists` |
| backend GraphQL schema (delivery or admin) | `/docs/api/graphql`, `/docs/api/writing-data` |
| frontend `apps/frontend/messages/*.json` (a label renamed) | every page quoting that label in bold, in that locale (search `llms-full.txt` for the EN label) |
| editor UI flows (Dev host, Preview URL, Promote to draft, Publish) | `/docs/editor/*`, `/docs/start/quickstart`, `/docs/start/first-block`, screenshots on those pages |

If a change fits no row, search `https://www.cmssy.com/llms-full.txt` for the identifier, label or number you changed.

## The `Public docs:` line on code PRs

Every PR in cmssy, cmssy-sdk and cmssy-mcp carries exactly one line `Public docs: /docs/<page>; /docs/<page>` or `Public docs: none - <reason>`, checked in CI (cmssy#3718, cmssy-sdk#407, cmssy-mcp#291). When the code change hits a row of the map above, update those pages per this skill and name them in that line. `none` needs a reason that holds up: no documented behaviour, label, number or name changed.

## After publishing

Run in cmssy-web:

```bash
pnpm check:docs
```

It compares the live docs with the code: MCP tools, webhook events, `CMSSY_*` variables, CLI commands, `@cmssy/*` imports, and heading ids, heading count and code blocks across all five locales. Three more checks:

- **fallback**: a paragraph, list item, table cell or heading in pl/de/fr/es that is identical to en (25+ chars of real words, after code, URLs and the keep-English terms are removed) is a locale falling back to EN.
- **numbers**: limits and plan numbers stated in prose (`/docs/api/rate-limits`, `/docs/editor/limits`, media, forms, assistant) against `api.cmssy.io/public/limits` and `/public/plans` (`DOCS_API` overrides the host), the sources `/pricing` and the rate-limits tables render from. The en sentence is matched exactly; each locale must state the same numbers in the same order (numbers written as words are checked in en only). The facts live in `scripts/docs-facts.json`: when you add a sentence quoting a published number, add a fact (`page`, a `match` regex with one group per number, `values` as `source:path[/divisor]`).
- **labels**: bold admin labels per locale against cmssy `apps/frontend/messages/<locale>.json` (`CMSSY_REPO_REF`, default `main`). A menu path (`**A → B**`) must use labels that exist; an en bold that is an en.json value must appear in each locale as that key's value, at the same position. Needs `CMSSY_REPO_TOKEN` (read access to the private cmssy repo); without it the check prints a skip notice. A bold that looks like a label but is data or another product's UI goes into `notAdminLabels` in `scripts/docs-facts.json` with a `why` (optionally scoped with `page`; an entry with `page` and no `bold` checks only menu paths on that page). Bolds that open a list item with a colon (`**Term**: ...`) are terms, not labels. A locale whose bold count differs from en gets only its menu paths checked; the summary counts those pages. A label renamed in cmssy drops out silently (the en bold no longer matches en.json): when you rename a label, search `llms-full.txt` for the old one.

Exit 0 is clean, 1 is drift (fix it), 2 means the check itself failed (network, a source moved) and says nothing about the docs. `--skip-parity` skips the per-locale fetch and with it parity, fallback and labels. The same check runs every Monday (`.github/workflows/docs-drift.yml`) and opens or comments on one issue titled "Public docs drifted from code".

## Report

Per page: `slug | en | pl | de | fr | es | facts fixed (code path) | SEO | screenshot gaps | skipped (lock) | live check`.

# cmssy docs style guide

Applies to every docs page, in every locale, and to its `.md` twin. Where this guide and an older page disagree, this guide wins.

## 1. Voice

- Second person, present tense, active voice: "Run `init`." Not "The user should run", not "We will now run".
- State the fact once. No warm-up ("In this guide we will..."), no recap ("As we saw above..."), no closing line that restates the section.
- Plain words. Write "use", not "leverage"; "lets you", not "empowers you to"; "fast", not "blazing".
- Be exact. Write "in about 5 minutes", not "quickly"; "up to 1 hour", not "a while"; "Next.js 15+", not "recent Next.js".
- If something is a limit or a trap, say what happens: "Publish is disabled while Dev host is on." No "be careful" or "note that".
- `cmssy` is always lowercase, also at the start of a sentence and in titles. Never "Cmssy".

## 2. Sentences and paragraphs

| Unit | Limit |
|---|---|
| Sentence | 25 words maximum, 15 on average |
| Paragraph | 3 sentences or 60 words maximum. Anything longer becomes a list, steps or a table |
| Spaced dash ` - ` joining two clauses | 1 per paragraph at most. Otherwise split into two sentences or use a colon |
| Parentheses | 1 per sentence, under 8 words. Anything longer is its own sentence |
| Step body | 1-2 sentences, then the code |
| Quickstart | 300-600 words outside code |
| Concept or guide page | 1,500 words at most. Longer pages are split |

## 3. Slop list: delete on sight

| Pattern | Examples | Fix |
|---|---|---|
| Aphorism closers | "That split is the whole design." "The line between them does not move." | Delete. The next sentence already carries the fact |
| Cute payoffs | "takes a minute and saves an afternoon", "the ones worth reading" | Delete |
| Triple intro | description, then a paragraph restating it, then a third paraphrase | One sentence under the h1. Nothing else repeats it |
| Empty headings | `## Overview`, `## Introduction`, `## Quickstart` under `# Quickstart` | Delete the heading and start with the fact |
| Defensive narration | "by construction - not by a filter you have to remember", "nothing more" | Cut it, or state the fact plainly once |
| Marketing words | seamless, powerful, robust, effortless, blazing, simply, just, easily, world-class, unlock, supercharge, delve, leverage, empower | Delete or replace with the number or the action |
| Fake certainty | "always works", "never fails" | Say the condition: "works when the Preview URL is set" |
| Version-stamped claims | "verified with @cmssy/cli 16.11.0" | Delete. If a version matters, say "since 15.0" |
| Hedging stacks | "might possibly", "generally tends to" | Pick one, or state the fact |
| Bold everywhere | 4+ bold phrases in a paragraph | Bold only UI labels and the one word a reader must not miss |

Test for any sentence: if you delete it, does the reader lose a fact or an action? If not, delete it.

## 4. Page anatomy

Every page follows the same order. Nothing sits above the h1.

1. Breadcrumb and page actions (Copy page, View Markdown), in one row.
2. **h1**: the page title, the same string as the twin's `#` and frontmatter `title`. Exactly one per page.
3. **Lead**: one sentence, at most 2 lines, that says what the page gives you. It is also `seoDescription`, the llms.txt link description and the twin's `description`. Write it once and use it in all four places.
4. **Requirements**, only if there are any: a 1-3 item list.
5. **Body**: numbered steps for tasks; `##` sections for concepts.
6. **If something is off**: a 2-column Symptom | Fix table, on task pages only.
7. **Next**: 2-3 links, each with a verb ("Write your own block").

The date ("last updated") goes in the footer, not under the title.

## 5. Titles and headings

- Titles stand alone out of context: "Define a block", not "Define". Two pages never share a title. The short nav label can differ.
- Task page titles are verbs: "Install cmssy", "Deploy and publish". Concept page titles are nouns: "How cmssy works", "Layout regions".
- Sentence case: "Draft preview", not "Draft Preview".
- `##` for sections, `###` for sub-sections. Never skip a level. Never go below `###`.
- Step headings: `## 1. Get a token`. Numbered, start with a verb, under 6 words.
- No heading repeats its parent. No heading is a question unless it is in an FAQ.
- Every h2 and h3 carries an explicit `id`: the github-style slug of the EN heading (lowercase, spaces to `-`, punctuation dropped). The same id at the same position in every locale. Keep an existing id when the section survives.

## 6. Which block to use

| You have | Use | Do not use |
|---|---|---|
| A sequence the reader performs | Numbered steps, one action and at most one command each | Prose with "then... next... after that" |
| 3+ items that share 2+ attributes (variables, events, limits, packages) | Table | A list of bold-led sentences |
| Options with no order | Bullet list, under 15 words per item | A table with one column |
| A true alternative: framework, package manager | Tabs inside the single code component | Tabs for "more text" or "advanced" |
| A warning that changes the outcome (data loss, a disabled button, a secret) | One neutral callout **after** the step it qualifies, under 40 words | A callout above the h1, a stack of callouts, a callout holding a whole section |
| A flow across 3+ systems | A Mermaid diagram plus the same steps as text | A diagram with no text twin |
| A UI state the reader must find | A screenshot with alt text and a caption; no text baked into the image | A screenshot of text or code |

Callouts: at most 1 per screen and 2 per page. Labels are only **Note** and **Warning**.

## 7. Code examples

- **One component.** Every snippet, command and terminal view renders through the single CodeBlock with a Copy button. Copy copies exactly the text shown, minus the prompt and the output.
- **Language tag on every fence:** `bash`, `ts`, `tsx`, `js`, `json`, `graphql`, `text`, `diff`. Never `typescript`, `shell`, `sh`, `javascript` or a bare fence.
- **Copy-pasteable.** No `$` prompt in commands. No `...` inside code the reader runs, except the token placeholder `cs_...`. Output goes in its own `text` fence.
- **One command per fence** in steps, unless the commands always run together (`cd my-site` after `create-next-app`).
- **Real values.** `my-site`, `http://localhost:3000`, `hero`, `feature-card`. Never `foo`, `bar`, `YOUR_THING_HERE`. Secrets are always `cs_...`.
- **Filename** as the first-line comment: `// cmssy/blocks.ts`.
- **npm in the source.** The component generates pnpm, yarn and bun variants. Write `npx @cmssy/cli@latest`, never a pinned CLI version.
- **One example per concept.** Show the smallest code that works, then link to the reference.
- **Verify before publishing.** Every command and import path is checked against the current `@cmssy/*` release and the `init` templates. `pnpm check:docs` checks imports, CLI commands, env vars, MCP tools and webhook events.

## 8. Single source for repeated facts

Each of these lives on exactly one page. Every other page links to it and never copies it.

| Fact | Its one home |
|---|---|
| Environment variable table | `/docs/start/env` |
| Files `init` writes | `/docs/api/cli#init` |
| Install commands per framework | `/docs/start/installation` |
| Runnable examples (`cmssy-io/examples`) | `/docs` |
| Layout and regions | `/docs/rendering/layout-regions` |
| Rate-limit numbers | `/docs/api/rate-limits` |
| MCP tool list | `/docs/api/mcp-tools` (generated by cmssy-mcp) |

## 9. Terminology: one term per concept

UI labels are written exactly as the product shows them, in **bold**. Locale forms are in [terms.md](terms.md).

| Use | Not | Meaning |
|---|---|---|
| cmssy | Cmssy, CMSSY, the CMS | The product |
| organization | org (in prose), team, account | The billing owner of workspaces. `org` only in code (`CMSSY_ORG_SLUG`) |
| workspace | project, site, space | One content store: pages, models, media, block manifest |
| dashboard | admin, back office | The cmssy web app outside the page editor |
| editor | page builder (in prose), visual editor | The page editor that frames your site |
| your app | your site, your frontend | The Next.js, Astro or React Router app the reader owns |
| page | document, entry | A node in the page tree, with a URL |
| page type | template | A reusable page shape with its own fields |
| block | component (in prose), section, widget | A type you declare with `defineBlock` |
| block instance | block occurrence | One placed copy of a block on a page, with its values |
| block registry | blocks list | `cmssy/blocks.ts`, the array your app exports |
| block manifest | schema, manifest file | The workspace's stored copy of your block types |
| layout region | layout position, slot, zone | `header`, `footer`, any region declared with `layoutRegions` |
| model | collection, content type | A structured content type served by the API |
| record | entry, item, document | One item of a model |
| field | property, attribute | One value on a block, page or record |
| draft | unpublished version | Saved, not visible to the public API |
| publish | go live, deploy | Make the draft public. Publishing never deploys code |
| deploy | publish, ship | Push your app's code to a host |
| **Dev host** | dev mode, local preview | The per-user switch that frames `localhost` in the editor |
| **Preview URL** | preview domain, site URL | The workspace setting the editor frames for everyone |
| **Promote to draft** | promote, push dev changes | Moves your Dev host buffer into the page's real draft |
| Delivery API | content API, public API, CDN | The read API for published content |
| API token, `cs_` token | API key, secret key, access token | A token created under **API Tokens** |
| MCP server | the integration, the connector | `https://api.cmssy.io/mcp` |
| agent | AI, bot, LLM | Any MCP client acting on a workspace |
| assistant | Spotlight AI, copilot | The in-dashboard chat (`Cmd+K`) |
| React Router | Remix | The framework. The package is still `@cmssy/remix` |
| locale | language (in code contexts) | `en`, `pl`. "language" is fine in prose |

## 10. Translation rules

The workflow and the locale rules are in [translation.md](translation.md). In short:

- **Never translate:** code, commands, flags, file paths, package names, API and tool names (`get_site_setup`, `content.changed`), environment variables, URLs, field keys (`layoutRegions`), heading ids, the brand `cmssy`, framework names.
- **Always translate:** prose, headings, alt text, captions, table text (not the code cells), word-only tab labels, the lead and `seoDescription`, prose code comments (not filename comments).
- Write the English so it translates cleanly: one idea per sentence, no idioms, no puns.
- No text inside images.

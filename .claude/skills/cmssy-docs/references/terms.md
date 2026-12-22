# Canonical locale terms

Rule ([translation.md](translation.md) §2): concept and technical names stay English with native inflection; actions are local verbs; admin UI labels in bold use the localized panel label from cmssy `apps/frontend/messages/<locale>.json`. When unsure of a form, match `/docs/start/how-it-works` in that locale.

| en | pl |
|---|---|
| block | block, blocku, blocki, blocków |
| block instance | block instance (pl.: block instances) |
| block registry | block registry / registry |
| layout region | layout region |
| model / record | model, modele / record, recordy |
| draft | draft, draftu, drafty |
| workspace | workspace, workspace'u |
| Delivery API | Delivery API |
| API token | API token (short: token) |
| webhook, proxy, cache, locale, loader, SDK, MCP, CLI | as is |
| publish (verb) | opublikować |

Never in prose:
- pl: blok/bloki, rekord, wersja robocza, szkic, przestrzeń robocza, API dostawcze/dostarczania, token API, okablować, wypychać, odpalać

Exceptions: a bold admin UI label quoted from `messages/<locale>.json` keeps the panel's wording (e.g. **Przenieś do roboczej**, **Tokeny API**, **Ustawienia → Przestrzeń robocza**). Code is never changed.

pl style: lowercase ty/twój/ci/cię.

# Canonical locale terms

Rule ([translation.md](translation.md) §2): concept and technical names stay English with native inflection; actions are local verbs; admin UI labels in bold use the localized panel label from cmssy `apps/frontend/messages/<locale>.json`. When unsure of a form, match `/docs/start/how-it-works` in that locale.

| en | pl | de | fr | es |
|---|---|---|---|---|
| block | block, blocku, blocki, blocków | Block, Blocks | block, blocks | block, blocks |
| block instance | block instance (pl.: block instances) | Block Instance(s) | block instance(s) | block instance(s) |
| block registry | block registry / registry | Block Registry / Registry | le block registry | el block registry |
| layout region | layout region | Layout Region | layout region | layout region |
| model / record | model, modele / record, recordy | Model(s) / Record(s) | model(s) / record(s) | model(s) / record(s) |
| draft | draft, draftu, drafty | Draft(s) | draft(s) | draft(s) |
| workspace | workspace, workspace'u | Workspace | workspace | workspace |
| Delivery API | Delivery API | Delivery API | la Delivery API | la Delivery API |
| API token | API token (short: token) | API-Token | API token / token | API token / token |
| webhook, proxy, cache, locale, loader, SDK, MCP, CLI | as is | as is | as is | as is |
| publish (verb) | opublikować | veröffentlichen | publier | publicar |

Never in prose:
- pl: blok/bloki, rekord, wersja robocza, szkic, przestrzeń robocza, API dostawcze/dostarczania, token API, okablować, wypychać, odpalać
- de: Blöcke, Entwurf (prose), Modell, Delivery-API, verdrahten
- fr: bloc, brouillon, enregistrement, modèle (concept), espace de travail, API de diffusion, jeton, câbler
- es: bloque, borrador, registro (concept), modelo (concept), espacio de trabajo, API de entrega, cablear

Exceptions: a bold admin UI label quoted from `messages/<locale>.json` keeps the panel's wording (e.g. **Przenieś do roboczej**, **Tokeny API**, **Ustawienia → Przestrzeń robocza**). Code is never changed.

pl style: lowercase ty/twój/ci/cię.

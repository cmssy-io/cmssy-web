import { mediaUrl, type MediaLike } from "@cmssy/core";
import type { DocsArea } from "@/lib/docs-nav";
import { groupQuickstart } from "@/lib/docs-quickstart";
import { limitGroups, unitFor, wordFor, type AuthoredLabel, type PublishedLimits } from "@/lib/limits";
import { htmlToMarkdown, markdownHref } from "./html";

type Content = Record<string, unknown>;
export type BlockData = {
  locale?: string;
  limits?: PublishedLimits | null;
  areas?: DocsArea[];
};
type Renderer = (content: Content, base: string, data: BlockData) => string;

function records(value: unknown): Content[] {
  return Array.isArray(value)
    ? value.filter((item): item is Content => Boolean(item) && typeof item === "object")
    : [];
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function join(...parts: string[]): string {
  return parts.filter(Boolean).join("\n\n");
}

function heading(value: string, level: number): string {
  return value ? `${"#".repeat(level)} ${value}` : "";
}

function fenced(code: string, language: string): string {
  const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map((run) => run.length));
  const fence = "`".repeat(longest + 1);
  return `${fence}${language}\n${code}\n${fence}`;
}

function quickstart(rows: unknown, base: string): string[] {
  const tabs = groupQuickstart(
    records(rows).map((row) => ({
      tab: text(row.tab),
      runner: text(row.runner),
      command: text(row.command),
      note: text(row.note),
      noteLabel: text(row.noteLabel),
      noteUrl: text(row.noteUrl),
    })),
  );
  return tabs.map((tab) =>
    join(
      heading(tab.label, 3),
      ...(tab.runners.length > 1
        ? tab.runners.map((runner) =>
            join(heading(runner, 4), fenced(tab.commands[runner], "bash")),
          )
        : tab.runners.map((runner) => fenced(tab.commands[runner], "bash"))),
      tab.noteLabel && tab.noteUrl
        ? `${tab.note} [${tab.noteLabel}](${markdownHref(tab.noteUrl, base)})`.trim()
        : tab.note,
    ),
  );
}

function agentPrompt(content: Content): string {
  const prompt = text(content.agentPrompt).trim();
  if (!prompt) return "";
  return join(text(content.agentPromptLabel).trim() || "Prompt", fenced(prompt, "text"));
}

function linkList(items: unknown, base: string): string {
  return records(items)
    .filter((item) => text(item.title) && text(item.url))
    .map((item) => {
      const link = `[${text(item.title)}](${markdownHref(text(item.url), base)})`;
      return `- ${link}${text(item.description) ? `: ${text(item.description)}` : ""}`;
    })
    .join("\n");
}

const renderers: Record<string, Renderer> = {
  // The page title is the document heading; the article repeats it.
  "docs-article": (content, base) =>
    join(
      heading(text(content.title), 2),
      text(content.description),
      htmlToMarkdown(text(content.content), base),
    ),

  "docs-callout": (content, base) => {
    const label = text(content.type).toUpperCase() || "NOTE";
    const title = text(content.title);
    const body = htmlToMarkdown(text(content.content), base);
    return `**${label}${title ? `: ${title}` : ""}**\n\n${body}`.replace(/^/gm, "> ");
  },

  "docs-steps": (content, base) =>
    join(
      heading(text(content.heading), 2),
      text(content.description),
      agentPrompt(content),
      ...records(content.steps).map((step, index) =>
        join(
          heading(`${index + 1}. ${text(step.title)}`, 3),
          htmlToMarkdown(text(step.content), base),
        ),
      ),
    ),

  "docs-hero": (content, base) =>
    join(
      text(content.description),
      agentPrompt(content),
      ...quickstart(content.commands, base),
      records(content.quickLinks).length
        ? join(
            heading(text(content.quickLinksHeading), 2),
            text(content.quickLinksDescription),
            linkList(content.quickLinks, base),
            text(content.quickLinksMoreLabel) && text(content.quickLinksMoreUrl)
              ? `[${text(content.quickLinksMoreLabel)}](${markdownHref(text(content.quickLinksMoreUrl), base)})`
              : "",
          )
        : "",
    ),

  "docs-card-grid": (content, base) =>
    join(
      heading(text(content.heading), 2),
      text(content.description),
      linkList(content.cards, base),
    ),

  "docs-tabs": (content, base) =>
    join(
      ...records(content.tabs).map((tab) =>
        join(heading(text(tab.label), 3), htmlToMarkdown(text(tab.content), base)),
      ),
    ),

  "docs-rate-limits": (content, _base, data) => {
    const vocabulary = records(content.vocabulary) as AuthoredLabel[];
    const families = limitGroups(data.limits ?? null, records(content.groups) as AuthoredLabel[]);
    if (families.length === 0) return "";
    const cell = (value: string) => value.replace(/\|/g, "\\|");
    const rules = new Intl.PluralRules(data.locale ?? "en");
    const adjustable = text(content.adjustableLabel);
    return join(
      heading(text(content.title), 2),
      text(content.description),
      ...families.map((family) =>
        join(
          heading(family.label, 3),
          family.description,
          [
            `| ${cell(text(content.resourceHeader))} | ${cell(text(content.scopeHeader))} | ${cell(text(content.limitHeader))} |`,
            "| --- | --- | --- |",
            ...family.limits.map(
              (limit) =>
                `| ${cell(wordFor(vocabulary, limit.resource))} | ${cell(wordFor(vocabulary, limit.scope))} | ${limit.value} ${cell(unitFor(vocabulary, limit.unit, limit.value, rules))} / ${cell(wordFor(vocabulary, limit.window))}${limit.configurable && adjustable ? ` (${cell(adjustable)})` : ""} |`,
            ),
          ].join("\n"),
        ),
      ),
      text(content.caveat),
    );
  },

  "docs-areas": (content, base, data) => {
    const areas = data.areas ?? [];
    if (areas.length === 0) return "";
    return join(
      heading(text(content.heading), 2),
      text(content.description),
      areas
        .map(
          (area) =>
            `- [${area.label}](${markdownHref(area.slug, base)})${area.description ? `: ${area.description}` : ""}`,
        )
        .join("\n"),
    );
  },

  "docs-image": (content, base) => {
    const url = mediaUrl(content.src as MediaLike)?.trim();
    if (!url) return "";
    const clip =
      mediaUrl(content.videoMp4 as MediaLike)?.trim() ||
      mediaUrl(content.videoWebm as MediaLike)?.trim();
    const diagram = text(content.diagram).trim();
    return join(
      `![${text(content.alt)}](${markdownHref(url, base)})`,
      text(content.caption),
      clip ? `[${text(content.alt) || "Clip"}](${markdownHref(clip, base)})` : "",
      diagram ? fenced(diagram, "mermaid") : "",
    );
  },

  "docs-tool-catalogue": (content) =>
    join(
      heading(text(content.title), 2),
      text(content.description),
      records(content.tools)
        .filter((tool) => text(tool.name))
        .sort((a, b) => text(a.name).localeCompare(text(b.name)))
        .map(
          (tool) =>
            `- \`${text(tool.name)}\` (${text(tool.permission) || text(content.noPermissionLabel) || "none"}): ${text(tool.description)}`,
        )
        .join("\n"),
      text(content.note),
    ),
};

/** Navigation and conversion, not documentation. */
export const skippedDocsBlocks = new Set(["docs-sidebar", "cta"]);

/** Prose only. These are unused and already removed on main. */
const plainText = new Set([
  "docs-api-reference",
  "docs-code-block",
  "docs-feature-list",
  "docs-file-tree",
  "docs-props-table",
]);

/** Every docs block must be listed one way or another; a test holds this. */
export const handledDocsBlocks = new Set([
  ...Object.keys(renderers),
  ...skippedDocsBlocks,
  ...plainText,
]);

export function blockToMarkdown(
  type: string,
  content: Content,
  base: string,
  fallback?: (type: string, content: unknown) => string,
  data: BlockData = {},
): string {
  if (skippedDocsBlocks.has(type)) return "";
  return renderers[type]?.(content, base, data) ?? fallback?.(type, content) ?? "";
}

import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { BlockPropsSchema } from "@cmssy/types";
import { harvestBlockText } from "@/lib/docs-search-text";
import { blockToMarkdown, skippedDocsBlocks, type BlockData } from "./blocks";

type Field = { type: string; tab?: string; itemSchema?: Record<string, Field> };

const TEXT = new Set(["text", "textarea", "richText"]);

/** UI chrome, not content: labels, icons, decoration and sync keys. */
const CHROME = new Set([
  "icon",
  "fig",
  "eyebrow",
  "badge",
  "highlight",
  "tocTitle",
  "searchPlaceholder",
  "searchLabel",
  "allLabel",
  "resetLabel",
  "emptyLabel",
  "manualLabel",
  "copyLabel",
  "copiedLabel",
  "quickLinksEyebrow",
  "syncKey",
  "toolHeader",
  "permissionHeader",
  "purposeHeader",
  "noPermissionLabel",
  "runner",
  "key",
  "playLabel",
  "pauseLabel",
  "closeLabel",
]);

const DATA: Record<string, BlockData> = {
  "docs-rate-limits": {
    limits: {
      delivery: null,
      groups: ["zzgroups_keyzz"],
      protection: [
        {
          name: "a",
          group: "zzgroups_keyzz",
          resource: "zzvocabulary_keyzz",
          scope: "ip",
          unit: "requests",
          window: "minute",
          value: 10,
          configurable: true,
        },
      ],
    },
  },
  "docs-areas": {
    areas: [{ slug: "/docs/a", label: "Area", description: "About it.", pageCount: 1 }],
  },
};

/** Fields another part of the twin already carries. */
const ELSEWHERE: Record<string, string[]> = {
  "docs-hero": ["heading"],
};

function fill(schema: Record<string, Field>, path: string, markers: string[]) {
  const content: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(schema)) {
    if (field.tab === "style") continue;
    const id = `${path}${key}`;
    if (CHROME.has(key)) {
      if (key === "key") content[key] = `zz${id.replace(/\W/g, "")}zz`;
      continue;
    }
    if (TEXT.has(field.type)) {
      const marker = `zz${id.replace(/\W/g, "")}zz`;
      markers.push(marker);
      content[key] = field.type === "richText" ? `<p>${marker}</p>` : marker;
    } else if (field.type === "media") {
      content[key] = { url: "https://x.test/a.png" };
    } else if (field.type === "link") {
      content[key] = "/docs/x";
    } else if (field.type === "repeater" && field.itemSchema) {
      content[key] = [fill(field.itemSchema, `${id}_`, markers)];
    }
  }
  return content;
}

const types = readdirSync("blocks").filter(
  (name) => name.startsWith("docs-") && existsSync(`blocks/${name}/block.ts`),
);

describe("docs block twins", () => {
  it.each(types)("%s keeps every text field", async (type) => {
    const exports: Record<string, unknown> = await import(`../../blocks/${type}/block.ts`);
    const props = Object.entries(exports).find(([name]) => name.endsWith("Props"))?.[1] as
      | Record<string, Field>
      | undefined;
    if (!props) {
      expect(skippedDocsBlocks.has(type)).toBe(true);
      return;
    }
    const markers: string[] = [];
    const skip = new Set(ELSEWHERE[type] ?? []);
    const content = fill(
      Object.fromEntries(Object.entries(props).filter(([key]) => !skip.has(key))),
      "",
      markers,
    );
    const out = blockToMarkdown(type, content, "https://x.test", (_, value) =>
      harvestBlockText(props as unknown as BlockPropsSchema, value),
      DATA[type],
    );
    if (skippedDocsBlocks.has(type)) {
      expect(out).toBe("");
      return;
    }
    expect(markers.filter((marker) => !out.includes(marker))).toEqual([]);
  });
});

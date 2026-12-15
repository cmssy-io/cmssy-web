import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import type { PageBlockLike } from "@/lib/page-title";
import type { featuresProps } from "./block";

type Props = BlockProps<typeof featuresProps>;
export type Feature = NonNullable<Props["content"]["features"]>[number];
type Cover = { code: string; image?: string; guide: string; title: string; subtitle: string };

function cover(code: string, value?: Feature["languages"]): Cover | undefined {
  if (!value?.title) return;
  return { code, image: mediaUrl(value.coverImage) || undefined, guide: value.guide ?? "", title: value.title, subtitle: value.subtitle ?? "" };
}

// The block receives one locale. Pass only translated cover data from the same
// page through appContext, without exposing other locales or entire blocks.
export function featureContext(blocks: readonly PageBlockLike[], locales: string[]) {
  const covers: Cover[][] = [];
  for (const block of blocks) {
    if (block.type !== "features" || block.isActive === false || !block.content) continue;
    const source = block.content as Record<string, Props["content"]>;
    const group: Cover[] = [];
    for (const code of locales) {
      const cards = source[code]?.features;
      if (!Array.isArray(cards)) continue;
      const card = cards.find(item => item?.demo === "languages");
      const item = cover(code, card?.languages);
      if (item) group.push(item);
    }
    if (group.length) covers.push(group);
  }
  return covers.length ? { featureCovers: covers } : {};
}

export function translatedCovers(feature: Feature, context: Props["context"]) {
  const locale = context?.locale;
  if (feature.demo !== "languages" || !locale) return [];
  const active = cover(locale.current, feature.languages);
  const groups = context?.app?.featureCovers as Cover[][] | undefined;
  const group = groups?.length === 1 ? groups[0] : groups?.find(items =>
    items.some(item => item.code === locale.current && item.title === active?.title &&
      item.guide === active?.guide && item.subtitle === active?.subtitle));
  // Editor changes to the current locale take precedence over the page snapshot.
  return locale.enabled.flatMap(code => {
    const item = code === locale.current ? active : group?.find(entry => entry.code === code);
    return item ? [item] : [];
  });
}

export function exampleCopy(feature: Feature, context: Props["context"]) {
  const products = feature.commerce?.products ?? [];
  const options = feature.forms?.options ?? [];
  const roles = feature.permissions;
  return {
    ...feature.history,
    ...feature.commerce,
    ...feature.forms,
    ...feature.webhooks,
    ...roles,
    images: products.map(item => mediaUrl(item.image)),
    names: products.map(item => item.name),
    sizes: products.map(item => item.size),
    productPrices: products.map(item => item.price),
    topics: options.map(item => item.topic ?? ""),
    suggestions: options.map(item => item.message ?? ""),
    people: [roles?.editorName ?? "", roles?.publisherName ?? ""],
    rights: [roles?.editLabel, roles?.publishLabel],
    language: feature.languages?.language,
    travel: translatedCovers(feature, context),
  };
}

export type ExampleCopy = ReturnType<typeof exampleCopy>;

/**
 * The cover arrives as JSON with no promised shape: older pages store a url
 * string, newer ones a media reference. Narrow at runtime and treat anything
 * else, or an empty url, as no cover.
 */
export function coverUrl(
  fields: ReadonlyArray<{ fieldKey: string; value: unknown }> | null | undefined,
): string | undefined {
  const value = fields?.find((f) => f.fieldKey === "cover_image")?.value;
  const url =
    typeof value === "string"
      ? value
      : value && typeof value === "object" && "url" in value
        ? (value as { url?: unknown }).url
        : undefined;
  return typeof url === "string" && url !== "" ? url : undefined;
}

/**
 * The cover's alt text, for og:image:alt. Only a media reference carries one;
 * a legacy url string, or a reference without alt, has none.
 */
export function coverAlt(
  fields: ReadonlyArray<{ fieldKey: string; value: unknown }> | null | undefined,
): string | undefined {
  const value = fields?.find((f) => f.fieldKey === "cover_image")?.value;
  const alt =
    value && typeof value === "object" && "alt" in value
      ? (value as { alt?: unknown }).alt
      : undefined;
  return typeof alt === "string" && alt.trim() !== "" ? alt.trim() : undefined;
}

type BlockLike = { type?: string | null; content?: unknown };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mediaField(value: unknown): { url?: string; alt?: string } {
  if (!isRecord(value)) return {};
  const url = typeof value.url === "string" && value.url ? value.url : undefined;
  const alt =
    typeof value.alt === "string" && value.alt.trim() ? value.alt.trim() : undefined;
  return { ...(url ? { url } : {}), ...(alt ? { alt } : {}) };
}

/**
 * The cover's alt in the reader's language, from the post's blog-post-hero:
 * its coverImage is a localized field (`content[locale].coverImage`), the
 * cover_image custom field is not, so every language used to get the English
 * alt. Falls back to the default language's hero alt. Only when the hero shows
 * the same image as the cover (or does not say which): an alt describes one
 * picture.
 */
export function heroCoverAlt(
  blocks: readonly BlockLike[] | null | undefined,
  locale: string,
  defaultLocale: string,
  cover?: string,
): string | undefined {
  const hero = blocks?.find((block) => block.type === "blog-post-hero");
  if (!hero || !isRecord(hero.content)) return undefined;
  const content = hero.content;
  for (const lang of [locale, defaultLocale]) {
    const bucket = content[lang];
    const media = mediaField(isRecord(bucket) ? bucket.coverImage : undefined);
    if (!media.alt) continue;
    if (cover && media.url && media.url !== cover) return undefined;
    return media.alt;
  }
  // A coverImage stored outside the language keys (not localized).
  const shared = mediaField(content.coverImage);
  if (!shared.alt || (cover && shared.url && shared.url !== cover)) {
    return undefined;
  }
  return shared.alt;
}

/**
 * og:image:alt: the hero's alt in the reader's language, else the cover
 * field's alt, else the title the card shows the image under. The site
 * default image (no cover) has no alt of its own: the title.
 */
export function ogImageAlt({
  cover,
  heroAlt,
  coverFieldAlt,
  title,
}: {
  cover: string | undefined;
  heroAlt: string | undefined;
  coverFieldAlt: string | undefined;
  title: string | undefined;
}): string | undefined {
  if (!cover) return title;
  return heroAlt ?? coverFieldAlt ?? title;
}

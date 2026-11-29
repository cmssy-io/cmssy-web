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

import { createClient, DEFAULT_CMSSY_API_URL } from "@cmssy/core";
import { NEXT_BUILD_PHASE } from "@cmssy/next";
import { cmssy } from "@/cmssy/config";

// Shared caches store published content. Only the renderer applies developer overlays.
export const delivery = createClient({ ...cmssy, devToken: undefined });

export function resolveApiUrl(): string {
  const explicit = cmssy.apiUrl?.trim();
  if (explicit) return explicit;
  const fromEnv = process.env.CMSSY_API_URL?.trim();
  return fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_CMSSY_API_URL;
}

export function degradeOutsideBuild<T>(
  error: unknown,
  fallback: T,
  what: string,
): T {
  if (process.env.NEXT_PHASE === NEXT_BUILD_PHASE) throw error;
  console.error(`[cmssy-web] ${what} could not be fetched`, error);
  return fallback;
}

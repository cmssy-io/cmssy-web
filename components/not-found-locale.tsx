"use client";

import type { ReactNode } from "react";
import { useCmssyLocale } from "./cmssy-locale";

// Next's not-found boundary has no params. The parent layout already resolved
// the visitor's language, including rewrites for unprefixed URLs.
export function NotFoundLocale({ pages, fallback }: {
  pages: Record<string, ReactNode>;
  fallback: string;
}) {
  const locale = useCmssyLocale()?.current ?? fallback;
  return pages[locale] ?? pages[fallback];
}

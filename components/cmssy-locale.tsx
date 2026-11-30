"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, type ComponentProps } from "react";
import { localizeContentHref } from "@/lib/localize-html-links";

export interface LocaleContextValue {
  current: string;
  default: string;
  enabled: string[];
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function CmssyLocaleProvider({
  value,
  children,
}: {
  value: LocaleContextValue;
  children: React.ReactNode;
}) {
  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

/**
 * Keeps `<html lang>` on the language actually being read.
 *
 * The public route server-renders it (app/[locale]/layout.tsx); the editor's
 * root layout cannot see the path and ships the workspace default, which this
 * corrects. It also covers a client navigation that changes the language.
 */
export function LocaleSync() {
  const locale = useCmssyLocale();
  const current = locale?.current;
  useEffect(() => {
    if (current) document.documentElement.lang = current;
  }, [current]);
  return null;
}

export function useCmssyLocale(): LocaleContextValue | null {
  return useContext(LocaleContext);
}

export interface CmssyLinkProps extends Omit<
  ComponentProps<typeof Link>,
  "href" | "locale"
> {
  href: string;
  locale?: LocaleContextValue;
}

export function CmssyLink({ href, locale, ...rest }: CmssyLinkProps) {
  const fromContext = useCmssyLocale();
  const active = locale ?? fromContext;
  const resolved = localizeContentHref(href, active);
  return <Link href={resolved} {...rest} />;
}

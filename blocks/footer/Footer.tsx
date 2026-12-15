"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Braces,
  ChevronDown,
  Github,
  Linkedin,
  X,
  Youtube,
} from "lucide-react";
import { ServiceStatus } from "./ServiceStatus";
import { Wordmark } from "./Wordmark";
import styles from "./footer.module.css";
import { CmssyLink } from "@/components/cmssy-locale";
import { mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import { CmssyMark } from "@/components/cmssy-mark";
import { Container } from "@/components/container";
import { LanguageSwitcher } from "@/components/language-switcher";
import type { footerProps } from "./block";

const translations: Record<
  string,
  {
    top: string;
    built: string;
    rights: string;
    close: string;
    inspect: string;
    navigation: string;
  }
> = {
  en: {
    navigation: "Footer",
    top: "Back to top",
    built: "Built on cmssy",
    rights: "All rights reserved.",
    close: "Close",
    inspect: "View footer JSON",
  },
  pl: {
    navigation: "Stopka",
    top: "Wróć na górę",
    built: "Zbudowano na cmssy",
    rights: "Wszelkie prawa zastrzeżone.",
    close: "Zamknij",
    inspect: "Pokaż JSON stopki",
  },
  de: {
    navigation: "Fußzeile",
    top: "Nach oben",
    built: "Erstellt mit cmssy",
    rights: "Alle Rechte vorbehalten.",
    close: "Schließen",
    inspect: "Footer als JSON anzeigen",
  },
  es: {
    navigation: "Pie de página",
    top: "Volver arriba",
    built: "Creado con cmssy",
    rights: "Todos los derechos reservados.",
    close: "Cerrar",
    inspect: "Ver JSON del pie de página",
  },
  fr: {
    navigation: "Pied de page",
    top: "Haut de page",
    built: "Créé avec cmssy",
    rights: "Tous droits réservés.",
    close: "Fermer",
    inspect: "Voir le JSON du pied de page",
  },
};

function XLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M2 2h6.4l5.1 6.9L19.6 2h2.3l-7.3 8.3L22.5 22H16l-5.7-7.8L3.5 22H1.2l8.1-9.2L2 2Zm3.2 1.7L17 20.3h2.3L7.5 3.7H5.2Z" />
    </svg>
  );
}

export default function Footer({
  content,
  context,
}: BlockProps<typeof footerProps>) {
  const {
    logo,
    logoText,
    tagline,
    linkColumns = [],
    showSocial = true,
    twitterUrl,
    githubUrl,
    linkedinUrl,
    youtubeUrl,
    metaLine,
    builtOnText,
    copyrightText,
    showLanguageSwitcher = false,
  } = content;
  const logoUrl = mediaUrl(logo);

  const i18n = context?.locale
    ? {
        enabledLanguages: context.locale.enabled,
        defaultLanguage: context.locale.default,
        currentLanguage: context.locale.current,
      }
    : undefined;
  const hasLanguageSwitcher =
    showLanguageSwitcher && i18n && i18n.enabledLanguages.length > 1;

  const statusLink = linkColumns
    .flatMap((column) => column.links ?? [])
    .find((link) => /^https:\/\/status\.cmssy\.io\/?$/.test(link.href));
  const currentYear = new Date().getFullYear();
  const socials = [
    { url: twitterUrl, Icon: XLogo, label: "X" },
    { url: githubUrl, Icon: Github, label: "GitHub" },
    { url: linkedinUrl, Icon: Linkedin, label: "LinkedIn" },
    { url: youtubeUrl, Icon: Youtube, label: "YouTube" },
  ].filter((s) => s.url);

  const copy = translations[i18n?.currentLanguage ?? "en"] ?? translations.en;
  const [expanded, setExpanded] = useState<number | null>(null);
  const id = useId();
  const inspector = useRef<HTMLDialogElement>(null);
  const built = builtOnText === "Built on cmssy" ? copy.built : builtOnText;
  const rights = copyrightText?.replace(/All rights reserved\.$/, copy.rights);
  const technicalLinks = metaLine === "This site ships llms.txt + schema.org";
  const [inspectOpen, setInspectOpen] = useState(false);

  return (
    <footer className={styles.footer}>
      <Container>
        <div className={styles.layout}>
          {built && (
            <div className={styles.selection} aria-hidden="true">
              <span>
                <Braces size={13} />
                footer.json
              </span>
            </div>
          )}
          <div className={styles.identity}>
            <CmssyLink href="/" className={styles.brand}>
              {logoUrl ? (
                <Image
                  src={logoUrl}
                  alt={logoText ? "" : "cmssy"}
                  width={120}
                  height={36}
                  className="h-9 w-auto"
                />
              ) : (
                <CmssyMark className={styles.mark} />
              )}
              {logoText || (!logoUrl && "cmssy")}
            </CmssyLink>
            {tagline && <p>{tagline}</p>}
            {showSocial && socials.length > 0 && (
              <div className={styles.socials}>
                {socials.map(({ url, Icon, label }) => (
                  <a
                    key={label}
                    href={url}
                    aria-label={label}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon className="size-[18px]" />
                    <ArrowUpRight
                      className={styles.external}
                      size={11}
                      aria-hidden="true"
                    />
                    <span aria-hidden="true">{label}</span>
                  </a>
                ))}
              </div>
            )}
            {statusLink && (
              <ServiceStatus
                locale={i18n?.currentLanguage ?? "en"}
                href={statusLink.href}
              />
            )}
          </div>
          <nav className={styles.columns} aria-label={copy.navigation}>
            {linkColumns.map((column, index) => (
              <div
                key={column.title}
                className={styles.group}
                data-open={expanded === index}
              >
                <h2>
                  <span>{column.title}</span>
                  <button
                    type="button"
                    aria-expanded={expanded === index}
                    aria-controls={id + index}
                    onClick={() =>
                      setExpanded(expanded === index ? null : index)
                    }
                  >
                    {column.title}
                    <ChevronDown size={17} />
                  </button>
                </h2>
                <ul id={id + index}>
                  {(column.links ?? [])
                    .filter((link) => link !== statusLink)
                    .map((link) => (
                      <li key={link.name}>
                        <CmssyLink href={link.href}>
                          {link.name}
                          {/^https?:/.test(link.href) && (
                            <ArrowUpRight size={14} aria-hidden="true" />
                          )}
                        </CmssyLink>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        {logoText?.toLowerCase() === "cmssy" && <Wordmark />}
        <div className={styles.base}>
          {rights && (
            <small>
              © {currentYear} {rights}
            </small>
          )}
          {metaLine && (
            <div className={styles.meta}>
              {technicalLinks ? (
                <>
                  <a href="/llms.txt" data-no-localize>
                    llms.txt
                  </a>
                  <a
                    href="https://schema.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    schema.org <ArrowUpRight size={13} />
                  </a>
                </>
              ) : (
                metaLine
              )}
            </div>
          )}
          {hasLanguageSwitcher && i18n && <LanguageSwitcher {...i18n} />}
          {built && (
            <>
              <button
                type="button"
                className={styles.built}
                aria-haspopup="dialog"
                aria-label={built + " - " + copy.inspect}
                onClick={() => {
                  setInspectOpen(true);
                  inspector.current?.showModal();
                }}
              >
                <Braces size={17} />
                {built}
              </button>
              <dialog
                ref={inspector}
                className={styles.dialog}
                aria-label="footer.json"
                onClose={() => setInspectOpen(false)}
                onClick={(event) => {
                  if (event.target === event.currentTarget)
                    inspector.current?.close();
                }}
              >
                <div>
                  <div className={styles.file}>
                    <Braces size={17} />
                    footer.json
                    <button
                      type="button"
                      aria-label={copy.close}
                      onClick={() => inspector.current?.close()}
                    >
                      <X size={19} />
                    </button>
                  </div>
                  {inspectOpen && (
                    <pre tabIndex={0}>
                      <code>
                        {JSON.stringify(
                          {
                            type: "footer",
                            content: {
                              logoText,
                              tagline,
                              linkColumns: linkColumns.map(
                                ({ title, links }) => ({
                                  title,
                                  links: (links ?? []).map(
                                    ({ name, href }) => ({ name, href }),
                                  ),
                                }),
                              ),
                            },
                          },
                          null,
                          2,
                        )
                          .split(/("(?:[^"\\]|\\.)*")(?=:)/g)
                          .map((chunk, i) =>
                            i % 2 ? <span key={i}>{chunk}</span> : chunk,
                          )}
                      </code>
                    </pre>
                  )}
                </div>
              </dialog>
            </>
          )}
          <button
            type="button"
            className={styles.top}
            aria-label={copy.top}
            title={copy.top}
            onClick={() => {
              document
                .querySelector<HTMLElement>("header a")
                ?.focus({ preventScroll: true });
              window.scrollTo({
                top: 0,
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              });
            }}
          >
            <ArrowUp size={19} />
          </button>
        </div>
      </Container>
    </footer>
  );
}

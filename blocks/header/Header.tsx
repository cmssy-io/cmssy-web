"use client";
import { canResizeImage } from "@cmssy/next/image-loader";
import {
  ArrowRight,
  ChartColumn,
  Blocks,
  BookOpen,
  Box,
  BrainCircuit,
  Cloud,
  Code,
  Cpu,
  Database,
  FileText,
  Gauge,
  Globe,
  Headphones,
  Heart,
  CircleHelp,
  Image as ImageIcon,
  Key,
  Layers,
  LayoutGrid,
  Lock,
  Mail,
  MessageSquare,
  Monitor,
  Paintbrush,
  Palette,
  Puzzle,
  Rocket,
  Search,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Terminal,
  Users,
  WandSparkles,
  Zap,
  ChevronDown,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { ActionLink } from "@/components/action-link";
import Image from "next/image";
import { CmssyLink } from "@/components/cmssy-locale";
import { useCallback, useEffect, useRef, useState } from "react";
import { CmssyMark } from "@/components/cmssy-mark";
import { Container } from "@/components/container";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle, useTheme } from "@/components/theme";
import { usePathname } from "next/navigation";
import styles from "./header.module.css";
import { localizeHref, mediaUrl } from "@cmssy/core";
import type { BlockProps } from "@cmssy/react";
import type { headerProps } from "./block";
import type { HeaderIconName } from "./icons";

interface BlockStyle {
  logoSize?: "sm" | "md" | "lg";
  transparent?: boolean;
  announcementBg?: string;
  announcementTextColor?: string;
}

const iconMap: Record<HeaderIconName, LucideIcon> = {
  ArrowRight,
  ChartColumn,
  Blocks,
  BookOpen,
  Box,
  BrainCircuit,
  Cloud,
  Code,
  Cpu,
  Database,
  FileText,
  Gauge,
  Globe,
  Headphones,
  Heart,
  CircleHelp,
  Image: ImageIcon,
  Key,
  Layers,
  LayoutGrid,
  Lock,
  Mail,
  MessageSquare,
  Monitor,
  Paintbrush,
  Palette,
  Puzzle,
  Rocket,
  Search,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Terminal,
  Users,
  WandSparkles,
  Zap,
};

function IconRenderer({
  name,
  className,
}: {
  name?: HeaderIconName;
  className?: string;
}) {
  const Icon = name ? iconMap[name] : undefined;
  if (!Icon) return null;
  return <Icon className={className} />;
}

interface NavChild {
  quickstart?: boolean;
  label: string;
  description?: string;
  url: string;
  icon?: HeaderIconName;
  openInNewTab?: boolean;
}

interface NavItem {
  activePath?: string;
  placement?: string;
  label: string;
  url?: string;
  openInNewTab?: boolean;
  columns?: "none" | "1" | "2" | "3";
  children?: NavChild[];
}

interface PlatformContext {
  auth?: {
    isAuthenticated: boolean;
    customer: {
      id: string;
      email: string;
      profile: {
        firstName?: string | null;
        lastName?: string | null;
        displayName?: string | null;
        avatarUrl?: string | null;
      };
    } | null;
    logout: () => Promise<void>;
  };
  locale?: {
    current: string;
    default: string;
    enabled: string[];
    localizeHref?: (href: string) => string;
  };
  language: string;
  isPreview?: boolean;
  /** Whatever the route handed the renderer; see the layouts. */
  app?: {
    branding?: {
      logoUrl?: string | null;
      logoDarkUrl?: string | null;
    } | null;
  };
}

interface HeaderProps {
  content: BlockProps<typeof headerProps>["content"];
  context?: PlatformContext;
  style?: BlockStyle;
}

function EditorPreview({ src, poster }: { src?: string; poster?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const player = video.current;
    const link = player?.closest("a");
    if (!player || !link) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const syncProgress = () => {
      if (
        progress.current &&
        Number.isFinite(player.duration) &&
        player.duration > 0
      ) {
        progress.current.style.transform =
          "scaleX(" + player.currentTime / player.duration + ")";
      }
      frame = requestAnimationFrame(syncProgress);
    };
    const stop = () => cancelAnimationFrame(frame);
    const start = () => {
      stop();
      syncProgress();
    };
    player.addEventListener("playing", start);
    player.addEventListener("pause", stop);
    const update = () => {
      if (!reduced.matches && link.matches(":hover, :focus-visible")) {
        void player.play().catch(() => {
          /* Keep the poster when playback is blocked. */
        });
      } else {
        player.pause();
      }
    };
    const events = ["pointerenter", "pointerleave", "focus", "blur"];
    events.forEach((event) => link.addEventListener(event, update));
    reduced.addEventListener("change", update);
    update();
    return () => {
      events.forEach((event) => link.removeEventListener(event, update));
      reduced.removeEventListener("change", update);
      player.removeEventListener("playing", start);
      player.removeEventListener("pause", stop);
      stop();
      player.pause();
    };
  }, [src]);
  if (!src) {
    return poster ? <Image src={poster} alt="" fill unoptimized className="object-cover object-left-top" /> : null;
  }
  return (
    <>
      <video
        ref={video}
        aria-hidden="true"
        muted
        playsInline
        loop
        preload="none"
        poster={poster}
        src={src}
      />
      <span className={styles.progress} aria-hidden="true">
        <span ref={progress} />
      </span>
    </>
  );
}

function MegaMenuItem({ child }: { child: NavChild }) {
  return (
    <CmssyLink
      href={child.url ?? "#"}
      target={child.openInNewTab ? "_blank" : undefined}
      rel={child.openInNewTab ? "noopener noreferrer" : undefined}
      className="group flex items-start gap-3 rounded-lg p-3 hover:bg-muted transition-colors"
    >
      {child.icon && iconMap[child.icon] && (
        <div className="mt-0.5 shrink-0 rounded-lg border bg-background p-2 text-foreground transition-colors group-hover:bg-sky-700 group-hover:text-white">
          <IconRenderer name={child.icon} className="h-4 w-4" />
        </div>
      )}
      <div>
        <div className="text-sm font-medium">{child.label}</div>
        {child.description && (
          <div className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
            {child.description}
          </div>
        )}
      </div>
    </CmssyLink>
  );
}

export default function Header({ content, context, style = {} }: HeaderProps) {
  const {
    logo,
    logoText,
    navigation = [],
    showCta = true,
    ctaLabel,
    ctaUrl,
    showSecondaryCta = false,
    secondaryCtaLabel,
    secondaryCtaUrl,
    showAnnouncement = false,
    announcementText,
    announcementLink = "",
    announcementDismissible = true,
    logoutButtonText,
    showLanguageSwitcher = true,
  } = content;
  const {
    logoSize = "md",
    announcementBg = "#00A8F0",
    announcementTextColor = "#10141C",
  } = style;

  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<number | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);

  const isAuthenticated = context?.auth?.isAuthenticated ?? false;
  const customer = context?.auth?.customer;
  const navItems = navigation as NavItem[];
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const pinned = useRef<number | null>(null);
  const i18n = context?.locale
    ? {
        enabledLanguages: context.locale.enabled,
        defaultLanguage: context.locale.default,
        currentLanguage: context.locale.current,
      }
    : undefined;
  // Shown by default on multilingual sites; set `showLanguageSwitcher: false`
  // on the block to hide it.
  const hasLanguageSwitcher =
    showLanguageSwitcher && i18n && i18n.enabledLanguages.length > 1;
  const homeHref =
    i18n && i18n.currentLanguage !== i18n.defaultLanguage
      ? `/${i18n.currentLanguage}`
      : "/";

  const hasDropdown = (item: NavItem) =>
    item.columns && item.columns !== "none" && item.children?.length;

  const cancelClose = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const product = navItems.find(item => item.placement === "product" && hasDropdown(item));
  const docs = navItems.find(item => item.placement === "docs" && hasDropdown(item));
  const demo = product && navItems.find(item => item.placement === "demo" && item.url && !hasDropdown(item));
  const blog = docs && navItems.find(item => item.placement === "blog" && item.url && !hasDropdown(item));
  const desktop = navItems.filter((item) => item !== demo && item !== blog);

  const marker = useRef<HTMLSpanElement>(null);
  const [highlight, setHighlight] = useState<number | null>(null);
  const path =
    homeHref === "/"
      ? pathname
      : pathname.replace(new RegExp("^" + homeHref + "(?=/|$)"), "");
  const matches = (url?: string) =>
    !!url && (path === url || path.startsWith(url + "/"));
  const current = desktop.findIndex(
    (item) =>
      matches(item.url) || matches(item.activePath) ||
      (item === product && matches(demo?.url)) ||
      (item === docs && matches(blog?.url)) ||
      (item !== product && item.children?.some((child) => matches(child.url))),
  );
  const selected = highlight ?? openDropdown ?? current;
  useEffect(() => {
    const bar = marker.current;
    const nav = bar?.parentElement;
    if (!bar || !nav) return;
    const target =
      nav.querySelectorAll<HTMLElement>("[data-nav-link]")[selected];
    if (!target) {
      bar.style.opacity = "0";
      return;
    }
    const position = () => {
      bar.style.transform = "translateX(" + target.offsetLeft + "px)";
      bar.style.width = target.offsetWidth + "px";
      bar.style.opacity = "1";
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(nav);
    observer.observe(nav.parentElement!);
    observer.observe(target);
    return () => observer.disconnect();
  }, [selected, pathname]);

  const close = useCallback(() => {
    cancelClose();
    pinned.current = null;
    setOpenDropdown(null);
  }, [cancelClose]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled((previous) => window.scrollY > (previous ? 8 : 40));
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (openDropdown === null) return;
    const outside = (e: Event) => {
      if (
        !headerRef.current
          ?.querySelector("[data-navigation]")
          ?.contains(e.target as Node)
      )
        close();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      headerRef.current
        ?.querySelector<HTMLButtonElement>(
          "[data-navigation] button[aria-expanded=true]",
        )
        ?.focus();
      close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [openDropdown, close]);

  useEffect(() => {
    const wide = matchMedia("(min-width: 64rem)");
    function reset() {
      close();
      setIsMobileMenuOpen(false);
    }
    wide.addEventListener("change", reset);
    return () => wide.removeEventListener("change", reset);
  }, [close]);

  useEffect(() => {
    const menu = dialog.current;
    if (!isMobileMenuOpen || !menu) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    menu.showModal();
    return () => {
      menu.close();
      document.body.style.overflow = previous;
    };
  }, [isMobileMenuOpen]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const chrome = chromeRef.current;
    if (!chrome) return;
    const root = document.documentElement;
    const publish = () =>
      root.style.setProperty("--site-chrome", `${chrome.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(chrome);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--site-chrome");
    };
  }, []);

  // The workspace owns both marks; the app hands them over through context.app
  // (see the layouts). A workspace without a dark variant keeps its one logo.
  const { theme } = useTheme();
  const branding = context?.app?.branding;
  const logoUrl = mediaUrl(logo);
  const themedLogo =
    theme === "dark" && branding?.logoDarkUrl ? branding.logoDarkUrl : logoUrl;

  const logoSizeClasses = {
    sm: "w-6 h-6",
    md: "w-8 h-8",
    lg: "w-10 h-10",
  };

  const logoTextSizeClasses = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
  };

  const showAnnouncementBar =
    showAnnouncement && announcementText && !announcementDismissed;

  const getUserInitial = () => {
    if (customer?.profile?.displayName) {
      return customer.profile.displayName[0].toUpperCase();
    }
    if (customer?.profile?.firstName) {
      return customer.profile.firstName[0].toUpperCase();
    }
    if (customer?.email) {
      return customer.email[0].toUpperCase();
    }
    return "U";
  };

  const getUserDisplayName = () => {
    if (customer?.profile?.displayName) {
      return customer.profile.displayName;
    }
    if (customer?.profile?.firstName && customer?.profile?.lastName) {
      return `${customer.profile.firstName} ${customer.profile.lastName}`;
    }
    if (customer?.profile?.firstName) {
      return customer.profile.firstName;
    }
    return customer?.email ?? "";
  };

  const handleLogout = async () => {
    if (context?.auth?.logout) {
      await context.auth.logout();
    }
  };

  const brand = (
    <CmssyLink href={homeHref} className="flex items-center gap-2">
      {themedLogo ? (
        <Image
          src={themedLogo}
          unoptimized={!canResizeImage(themedLogo)}
          alt={logoText ? "" : "Cmssy"}
          className={`${logoSizeClasses[logoSize]} object-contain`}
          width={120}
          height={40}
        />
      ) : (
        logoText && <CmssyMark className={logoSizeClasses[logoSize]} />
      )}
      {logoText && (
        <span
          className={`font-heading font-semibold ${logoTextSizeClasses[logoSize]}`}
        >
          {logoText}
        </span>
      )}
    </CmssyLink>
  );
  const signup = showCta && ctaLabel && ctaUrl && (
    <ActionLink href={ctaUrl} label={ctaLabel} compact />
  );

  return (
    <>
      <div ref={chromeRef} className="sticky top-0 z-50">
        {showAnnouncementBar && (
          <div
            className="grid w-full grid-cols-[1.25rem_minmax(0,1fr)_1.25rem] items-center gap-2 px-4 py-2 text-center text-sm"
            style={{
              backgroundColor: announcementBg,
              color: announcementTextColor,
            }}
          >
            <span aria-hidden />
            <span className="min-w-0 text-balance">
              {announcementLink ? (
                <CmssyLink href={announcementLink} className="hover:underline">
                  {announcementText}
                </CmssyLink>
              ) : (
                announcementText
              )}
            </span>
            {announcementDismissible ? (
              <button
                onClick={() => setAnnouncementDismissed(true)}
                className="justify-self-end hover:opacity-70"
                aria-label={content.uiDismiss}
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <span aria-hidden />
            )}
          </div>
        )}

        <div
          aria-hidden="true"
          className={styles.shade}
          data-visible={openDropdown !== null}
        />
        {/* Main Header */}
        <header
          ref={headerRef}
          className={styles.header}
          data-compact={isScrolled}
        >
          <Container as="nav">
            <div className={styles.row}>
              {brand}
              <div
                data-navigation
                className="hidden lg:flex h-full items-center gap-0.5 xl:gap-2"
                onPointerLeave={() => setHighlight(null)}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget))
                    setHighlight(null);
                }}
              >
                <span
                  aria-hidden="true"
                  ref={marker}
                  className={styles.indicator}
                />
                {desktop.map((item, index) => {
                  const active = openDropdown === index;
                  const tracking = {
                    "data-nav-link": "",
                    onPointerEnter: () => setHighlight(index),
                    onFocus: () => setHighlight(index),
                  };
                  if (!hasDropdown(item))
                    return (
                      <CmssyLink
                        key={index}
                        href={item.url ?? "#"}
                        target={item.openInNewTab ? "_blank" : undefined}
                        rel={
                          item.openInNewTab ? "noopener noreferrer" : undefined
                        }
                        {...tracking}
                        className={styles.navLink}
                        onClick={close}
                        aria-current={path === item.url ? "page" : undefined}
                        onFocus={() => {
                          close();
                          setHighlight(index);
                        }}
                      >
                        {item.label}
                      </CmssyLink>
                    );
                  const preview = item === product && demo;
                  const start =
                    item === docs
                      ? item.children?.find(
                          (child) => child.quickstart,
                        )
                      : undefined;
                  return (
                    <div
                      key={index}
                      className="flex items-center h-full"
                      onPointerEnter={(e) => {
                        if (e.pointerType !== "mouse") return;
                        cancelClose();
                        if (!active)
                          closeTimeoutRef.current = setTimeout(() => {
                            pinned.current = null;
                            setOpenDropdown(index);
                          }, 100);
                      }}
                      onPointerLeave={(e) => {
                        if (e.pointerType !== "mouse") return;
                        cancelClose();
                        if (
                          !e.currentTarget.matches(":focus-within") ||
                          pinned.current === null
                        )
                          closeTimeoutRef.current = setTimeout(close, 180);
                      }}
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget)) close();
                      }}
                    >
                      <button
                        type="button"
                        {...tracking}
                        className={styles.navLink}
                        aria-expanded={active}
                        onClick={() => {
                          cancelClose();
                          if (active && pinned.current === index) close();
                          else {
                            pinned.current = index;
                            setOpenDropdown(index);
                          }
                        }}
                      >
                        {item.label}
                        <ChevronDown size={14} />
                      </button>
                      {active && (
                        <div
                          className={styles.panel}
                          data-layout={
                            preview
                              ? "preview"
                              : item === docs
                                ? "2"
                                : item.columns
                          }
                          onClick={(e) => {
                            if ((e.target as Element).closest("a")) close();
                          }}
                        >
                          {start && (
                            <CmssyLink
                              href={start.url}
                              target={start.openInNewTab ? "_blank" : undefined}
                              className={styles.quickstart}
                            >
                              <div>
                                <strong>{start.label}</strong>
                                <span>{start.description}</span>
                              </div>
                              {content.installCommand && (
                                <code><span>$</span> {content.installCommand}</code>
                              )}
                              <ArrowRight size={18} />
                            </CmssyLink>
                          )}
                          <div className={styles.links}>
                            {item.children
                              ?.filter((child) => child !== start)
                              .map((child, i) => (
                                <MegaMenuItem key={i} child={child} />
                              ))}
                          </div>
                          {item === docs && blog?.url && (
                            <CmssyLink
                              className={styles.blog}
                              href={blog.url}
                              target={blog.openInNewTab ? "_blank" : undefined}
                            >
                              <BookOpen size={16} />
                              {blog.label}
                              <ArrowRight size={16} />
                            </CmssyLink>
                          )}
                          {preview && (
                            <CmssyLink
                              className={styles.preview}
                              href={preview.url!}
                              target={
                                preview.openInNewTab ? "_blank" : undefined
                              }
                              rel={
                                preview.openInNewTab
                                  ? "noopener noreferrer"
                                  : undefined
                              }
                            >
                              <div>
                                <EditorPreview
                                  src={mediaUrl(content.editorVideo) || undefined}
                                  poster={mediaUrl(content.editorPoster) || undefined}
                                />
                              </div>
                              <span>
                                {preview.label} <span>{content.uiDemoName}</span>
                                <ArrowRight size={18} />
                              </span>
                            </CmssyLink>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="hidden lg:flex items-center gap-1 xl:gap-3">
                <ThemeToggle light={content.uiLight} dark={content.uiDark} />
                {hasLanguageSwitcher && (
                  <LanguageSwitcher label={content.uiLanguage}
                    enabledLanguages={i18n.enabledLanguages}
                    defaultLanguage={i18n.defaultLanguage}
                    currentLanguage={i18n.currentLanguage}
                  />
                )}
                {isAuthenticated && customer ? (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                      {customer.profile?.avatarUrl ? (
                        <Image
                          src={customer.profile.avatarUrl}
                          unoptimized
                          alt={getUserDisplayName()}
                          className="w-8 h-8 rounded-full object-cover"
                          width={32}
                          height={32}
                        />
                      ) : (
                        <span className="text-sm font-medium">
                          {getUserInitial()}
                        </span>
                      )}
                    </div>
                    {logoutButtonText && (
                      <button
                        onClick={handleLogout}
                        className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {logoutButtonText}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    {showSecondaryCta &&
                      secondaryCtaLabel &&
                      secondaryCtaUrl && (
                        <CmssyLink
                          href={secondaryCtaUrl}
                          className="inline-flex items-center justify-center rounded-md text-sm font-medium h-10 px-4 py-2 hover:bg-accent hover:text-accent-foreground transition-colors"
                        >
                          {secondaryCtaLabel}
                        </CmssyLink>
                      )}
                    {signup}
                  </>
                )}
              </div>

              <div className="flex lg:hidden items-center gap-2">
                {!isAuthenticated && signup && <div className="hidden sm:block">{signup}</div>}
                <button
                  className="grid size-11 shrink-0 place-items-center -mr-2"
                  onClick={() => setIsMobileMenuOpen(true)}
                  aria-label={content.uiOpen}
                  aria-expanded={isMobileMenuOpen}
                >
                  <Menu size={24} />
                </button>
              </div>
            </div>
          </Container>
        </header>
      </div>
      {isMobileMenuOpen && (
        <dialog
          ref={dialog}
          className={styles.drawer}
          aria-label={content.menuLabel}
          onCancel={() => setIsMobileMenuOpen(false)}
          onClick={(e) => {
            if (
              e.target === e.currentTarget ||
              (e.target as Element).closest("a")
            )
              setIsMobileMenuOpen(false);
          }}
        >
          <div className="bg-background">
            <div className="flex items-center justify-between h-16 px-4 border-b">
              {brand}
              <button
                className="p-2 -mr-2"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label={content.uiClose}
              >
                <X />
              </button>
            </div>
            <nav className="px-5">
              {navItems.map((item, index) =>
                hasDropdown(item) ? (
                  <details key={index} name="navigation">
                    <summary>
                      {item.label}
                      <ChevronDown size={18} />
                    </summary>
                    {item.children?.map((child, i) => (
                      <MegaMenuItem key={i} child={child} />
                    ))}
                  </details>
                ) : (
                  <CmssyLink
                    key={index}
                    href={item.url ?? "#"}
                    target={item.openInNewTab ? "_blank" : undefined}
                    rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                  >
                    {item.label}
                  </CmssyLink>
                ),
              )}
            </nav>
            <div className="flex items-center justify-between px-4 py-2">
              <ThemeToggle light={content.uiLight} dark={content.uiDark} />
              {hasLanguageSwitcher && (
                <div className="flex gap-1">
                  {i18n.enabledLanguages.map((lang) => (
                    <a
                      key={lang}
                      data-no-localize
                      href={localizeHref(pathname, {
                        current: lang,
                        default: i18n.defaultLanguage,
                        enabled: i18n.enabledLanguages,
                      })}
                      aria-current={
                        lang === i18n.currentLanguage ? "page" : undefined
                      }
                      className="px-2.5 min-[375px]:px-4 py-3 uppercase text-sm rounded-lg aria-[current=page]:bg-muted"
                    >
                      {lang}
                    </a>
                  ))}
                </div>
              )}
            </div>
            {/* Mobile CTAs */}
            <div className="border-t px-4 py-4">
              {isAuthenticated && customer ? (
                <div className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                      {customer.profile?.avatarUrl ? (
                        <Image
                          src={customer.profile.avatarUrl}
                          unoptimized
                          alt={getUserDisplayName()}
                          width={32}
                          height={32}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-medium">
                          {getUserInitial()}
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-medium truncate max-w-45">
                      {getUserDisplayName()}
                    </span>
                  </div>
                  {logoutButtonText && (
                    <button
                      onClick={handleLogout}
                      className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {logoutButtonText}
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {showSecondaryCta && secondaryCtaLabel && secondaryCtaUrl && (
                    <CmssyLink
                      href={secondaryCtaUrl}
                      className="inline-flex items-center justify-center rounded-md text-sm font-medium h-10 px-4 py-2 w-full border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {secondaryCtaLabel}
                    </CmssyLink>
                  )}
                  {showCta && ctaLabel && ctaUrl && (
                    <ActionLink href={ctaUrl} label={ctaLabel} className="w-full text-center" />
                  )}
                </div>
              )}
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}

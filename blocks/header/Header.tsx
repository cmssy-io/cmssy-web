"use client";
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
import Image from "next/image";
import { CmssyLink } from "@/components/cmssy-locale";
import { useCallback, useEffect, useRef, useState } from "react";
import { CmssyMark } from "@/components/cmssy-mark";
import { Container } from "@/components/container";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle, useTheme } from "@/components/theme";
import { mediaUrl } from "@cmssy/core";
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
  label: string;
  description?: string;
  url: string;
  icon?: HeaderIconName;
  openInNewTab?: boolean;
}

interface NavItem {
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

function MegaMenuItem({ child }: { child: NavChild }) {
  return (
    <CmssyLink
      href={child.url ?? "#"}
      target={child.openInNewTab ? "_blank" : undefined}
      rel={child.openInNewTab ? "noopener noreferrer" : undefined}
      className="group flex items-start gap-3 rounded-lg p-3 hover:bg-accent transition-colors"
    >
      {child.icon && iconMap[child.icon] && (
        <div className="mt-0.5 shrink-0 rounded-lg bg-sky-100 p-2 text-sky-600 transition-colors group-hover:bg-sky-500 group-hover:text-white">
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

  const closeDropdown = useCallback(() => {
    closeTimeoutRef.current = setTimeout(() => {
      setOpenDropdown(null);
    }, 150);
  }, []);

  const cancelClose = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close dropdown on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenDropdown(null);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    if (openDropdown === null) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openDropdown]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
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

  const getColumnClass = (columns?: string) => {
    switch (columns) {
      case "3":
        return "grid-cols-3 min-w-[680px]";
      case "2":
        return "grid-cols-2 min-w-[520px]";
      default:
        return "grid-cols-1 min-w-[280px]";
    }
  };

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
                aria-label="Dismiss announcement"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <span aria-hidden />
            )}
          </div>
        )}

        {/* Main Header */}
        <header
          ref={headerRef}
          className={`w-full transition-[background-color,border-color,box-shadow] duration-300 ${isScrolled || isMobileMenuOpen ? "bg-background/95 backdrop-blur-lg border-b shadow-sm" : "bg-background border-b"}`}
        >
          <Container as="nav">
            <div className="relative flex items-center justify-between h-16">
              {/* Logo */}
              <CmssyLink href={homeHref} className="flex items-center gap-2">
                {themedLogo ? (
                  <Image
                    src={themedLogo}
                    alt={logoText || ""}
                    className={`${logoSizeClasses[logoSize]} object-contain`}
                    width={120}
                    height={40}
                  />
                ) : (
                  logoText && (
                    <CmssyMark className={logoSizeClasses[logoSize]} />
                  )
                )}
                {logoText && (
                  <span
                    className={`font-heading font-semibold ${logoTextSizeClasses[logoSize]}`}
                  >
                    {logoText}
                  </span>
                )}
              </CmssyLink>

              {/* Desktop navigation - centered */}
              <div className="hidden lg:flex items-center gap-1 absolute left-1/2 -translate-x-1/2">
                {navItems.map((item, index) =>
                  hasDropdown(item) ? (
                    <div
                      key={index}
                      className="relative"
                      onMouseEnter={() => {
                        cancelClose();
                        setOpenDropdown(index);
                      }}
                      onMouseLeave={closeDropdown}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setOpenDropdown(openDropdown === index ? null : index)
                        }
                        className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-md"
                        aria-expanded={openDropdown === index}
                        aria-haspopup="true"
                      >
                        {item.label}
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${openDropdown === index ? "rotate-180" : ""}`}
                        />
                      </button>

                      {/* Mega dropdown panel */}
                      {openDropdown === index && (
                        <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 z-50">
                          <div className="rounded-xl border bg-background/95 p-5 shadow-lg backdrop-blur-lg min-w-130">
                            <div
                              className={`grid gap-1 ${getColumnClass(item.columns)}`}
                            >
                              {item.children?.map((child, childIndex) => (
                                <MegaMenuItem key={childIndex} child={child} />
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <CmssyLink
                      key={index}
                      href={item.url ?? "#"}
                      target={item.openInNewTab ? "_blank" : undefined}
                      rel={
                        item.openInNewTab ? "noopener noreferrer" : undefined
                      }
                      className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-md"
                    >
                      {item.label}
                    </CmssyLink>
                  ),
                )}
              </div>

              {/* Desktop CTAs */}
              <div className="hidden lg:flex items-center gap-4">
                <ThemeToggle />
                {hasLanguageSwitcher && (
                  <LanguageSwitcher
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
                    {showCta && ctaLabel && ctaUrl && (
                      <CmssyLink
                        href={ctaUrl}
                        className="inline-flex items-center justify-center rounded-md text-sm font-semibold h-10 px-4 py-2 bg-elektryk text-ink transition-colors hover:bg-elektryk/85"
                      >
                        {ctaLabel}
                      </CmssyLink>
                    )}
                  </>
                )}
              </div>

              {/* Mobile menu button */}
              <button
                className="lg:hidden p-2 -mr-2 rounded-md hover:bg-muted/50 transition-colors"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
            </div>
          </Container>
        </header>
      </div>

      {/* Mobile fullscreen overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="flex h-full flex-col bg-background">
            {/* Mobile header with logo + close */}
            <div className="flex items-center justify-between h-16 px-4 border-b">
              <CmssyLink
                href={homeHref}
                className="flex items-center gap-2"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {logoUrl ? (
                  <Image
                    src={logoUrl}
                    alt={logoText || ""}
                    className={`${logoSizeClasses[logoSize]} object-contain`}
                    width={120}
                    height={40}
                  />
                ) : (
                  logoText && (
                    <CmssyMark className={logoSizeClasses[logoSize]} />
                  )
                )}
                {logoText && (
                  <span
                    className={`font-heading font-semibold ${logoTextSizeClasses[logoSize]}`}
                  >
                    {logoText}
                  </span>
                )}
              </CmssyLink>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 -mr-2 rounded-md hover:bg-muted/50 transition-colors"
                aria-label="Close menu"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto px-4 py-6">
              <div className="flex flex-col gap-6">
                {navItems.map((item, index) =>
                  hasDropdown(item) ? (
                    <div key={index}>
                      <div className="mb-3 font-mono text-xs text-muted-foreground">
                        {item.label}
                      </div>
                      <div className="flex flex-col gap-1">
                        {item.children?.map((child, childIndex) => (
                          <CmssyLink
                            key={childIndex}
                            href={child.url ?? "#"}
                            target={child.openInNewTab ? "_blank" : undefined}
                            rel={
                              child.openInNewTab
                                ? "noopener noreferrer"
                                : undefined
                            }
                            className="flex items-start gap-3 rounded-lg p-3 hover:bg-accent transition-colors"
                            onClick={() => setIsMobileMenuOpen(false)}
                          >
                            {child.icon && iconMap[child.icon] && (
                              <div className="mt-0.5 shrink-0 rounded-lg bg-sky-100 p-2 text-sky-600">
                                <IconRenderer
                                  name={child.icon}
                                  className="h-4 w-4"
                                />
                              </div>
                            )}
                            <div>
                              <div className="text-sm font-medium">
                                {child.label}
                              </div>
                              {child.description && (
                                <div className="mt-0.5 text-xs text-muted-foreground">
                                  {child.description}
                                </div>
                              )}
                            </div>
                          </CmssyLink>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <CmssyLink
                      key={index}
                      href={item.url ?? "#"}
                      target={item.openInNewTab ? "_blank" : undefined}
                      rel={
                        item.openInNewTab ? "noopener noreferrer" : undefined
                      }
                      className="text-lg font-semibold hover:text-foreground transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {item.label}
                    </CmssyLink>
                  ),
                )}
              </div>
            </div>

            {/* Mobile theme + language */}
            <div className="flex items-center gap-2 border-t px-4 py-3">
              <ThemeToggle />
            </div>
            {hasLanguageSwitcher && (
              <div className="border-t px-4 py-3">
                <LanguageSwitcher
                  enabledLanguages={i18n.enabledLanguages}
                  defaultLanguage={i18n.defaultLanguage}
                  currentLanguage={i18n.currentLanguage}
                />
              </div>
            )}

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
                    <CmssyLink
                      href={ctaUrl}
                      className="inline-flex items-center justify-center rounded-md text-sm font-semibold h-10 px-4 py-2 w-full bg-elektryk text-ink transition-colors hover:bg-elektryk/85"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {ctaLabel}
                    </CmssyLink>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

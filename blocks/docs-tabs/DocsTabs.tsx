"use client";

import { LiveResult } from "./LiveResult";
import { CodeBlockCopy } from "@/components/code-block-copy";
import css from "./showcase.module.css";
import { useId, useState } from "react";
import type { BlockProps } from "@cmssy/react";
import { localizeHtmlLinks } from "@/lib/localize-html-links";
import { Container } from "@/components/container";
import { getLucideIcon } from "@/components/get-lucide-icon";
import { resolveTabIndex, wrapTables } from "@/lib/docs-tab-sync";
import { useSyncedTab } from "@/lib/use-synced-tab";
import type { docsTabsProps, DocsTabsData } from "./block";
import { withStyle } from "@/lib/block-style";

export default function DocsTabs({
  content: rawContent,
  style,
  data,
  context,
}: BlockProps<typeof docsTabsProps, DocsTabsData>) {
  const content = withStyle(rawContent, style);
  const { tabs = [], defaultTab = 0, variant = "underline", syncKey } = content;

  const [localTab, setLocalTab] = useState(defaultTab);
  const { chosen, choose } = useSyncedTab(syncKey || undefined);
  const baseId = useId();
  const tabId = (index: number) => `${baseId}-tab-${index}`;
  const panelId = `${baseId}-panel`;

  const activeTab = resolveTabIndex(
    tabs.map((tab) => tab.label),
    chosen,
    localTab,
  );

  if (tabs.length === 0) {
    return (
      <Container className="py-6">
        <div data-block="docs-tabs-empty" />
      </Container>
    );
  }

  const activeContent = wrapTables(
    data?.tabsHtml?.[activeTab] ?? tabs[activeTab]?.content ?? "",
  );

  const selectTab = (index: number) => {
    setLocalTab(index);
    choose(tabs[index].label);
  };

  return (
    <Container className={content.showcase ? css.showcase : "py-6"}>
      {content.showcase && (
        <CodeBlockCopy key={activeTab} label={content.copyLabel}
          copiedLabel={content.copiedLabel} manualLabel={content.noPermissionLabel} />
      )}
      <div
        id={syncKey === "framework" && context?.page?.slug === "/docs/start/installation" ? "framework" : undefined}
        style={{ scrollMarginTop: "calc(var(--site-chrome,4rem) + 4rem)" }}
        className={
          variant === "bordered" ? "rounded-lg border overflow-hidden" : ""
        }
      >
        <div
          className={`flex min-w-0 items-center justify-between gap-2 ${
            variant === "underline"
              ? "border-b"
              : variant === "pills"
                ? "mb-4"
                : "border-b bg-muted/30"
          }`}
        >
          <div
            className={`no-scrollbar flex min-w-0 gap-0 overflow-x-auto ${
              variant === "pills" ? "gap-1 p-1 rounded-lg bg-muted/50" : ""
            }`}
            role="tablist"
            aria-orientation="horizontal"
          >
            {tabs.map((tab, index) => {
              const isActive = index === activeTab;
              const Icon = getLucideIcon(tab.icon);

              const baseClasses =
                "flex shrink-0 items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer outline-hidden";

              const variantClasses = {
                underline: isActive
                  ? "text-foreground border-b-2 border-primary -mb-px"
                  : "text-muted-foreground hover:text-foreground -mb-px border-b-2 border-transparent",
                pills: isActive
                  ? "text-foreground bg-background rounded-md shadow-sm"
                  : "text-muted-foreground hover:text-foreground rounded-md",
                bordered: isActive
                  ? "text-foreground bg-background border-b-2 border-primary -mb-px"
                  : "text-muted-foreground hover:text-foreground -mb-px border-b-2 border-transparent",
              };

              return (
                <button
                  key={index}
                  role="tab"
                  type="button"
                  id={tabId(index)}
                  aria-controls={panelId}
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onKeyDown={(event) => {
                    const step =
                      event.key === "ArrowRight"
                        ? 1
                        : event.key === "ArrowLeft"
                          ? -1
                          : 0;
                    if (!step) return;
                    event.preventDefault();
                    const next = (activeTab + step + tabs.length) % tabs.length;
                    selectTab(next);
                    document.getElementById(tabId(next))?.focus();
                  }}
                  onClick={() => selectTab(index)}
                  className={`${baseClasses} ${variantClasses[variant]}`}
                >
                  {Icon && <Icon className="h-4 w-4" />}
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className={content.showcase && content.preview ? css.split : "contents"}>
        <div
          key={content.showcase ? activeTab : panelId}
          id={panelId}
          role="tabpanel"
          aria-labelledby={tabId(activeTab)}
          className={variant === "bordered" ? "p-6" : "pt-4"}
        >
          <div
            className="prose docs-prose max-w-none
              prose-p:my-2
              prose-a:text-primary prose-a:no-underline prose-a:hover:underline
              prose-ul:my-2 prose-li:my-0
              [&_.docs-table]:overflow-x-auto [&_.docs-table>table]:my-0 [&_.docs-table]:my-4
            "
            dangerouslySetInnerHTML={{
              __html: localizeHtmlLinks(activeContent, context?.locale),
            }}
          />
        </div>
        {content.showcase && content.preview && (
          <LiveResult preview={content.preview} mode={tabs[activeTab]?.result} />
        )}
        </div>
      </div>
    </Container>
  );
}

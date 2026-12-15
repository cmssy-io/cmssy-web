import { CodeBlockCopy } from "./code-block-copy";
import { DocsAreaTabs } from "./docs-area-tabs";
import { DocsShell } from "./docs-shell";
import type { DocsSection } from "@/lib/docs-section";

function codeBlockLabels(section: DocsSection | null): React.CSSProperties {
  const vars: Record<string, string> = {};
  if (section?.ui.copyCode) vars["--cb-copy"] = JSON.stringify(section.ui.copyCode);
  if (section?.ui.copied) vars["--cb-copied"] = JSON.stringify(section.ui.copied);
  return vars as React.CSSProperties;
}

export function DocsCodeBlockCopy({
  section,
}: {
  section: DocsSection | null;
}) {
  return (
    <CodeBlockCopy
      label={section?.ui.copyCode}
      copiedLabel={section?.ui.copied}
      manualLabel={section?.ui.copyManual}
    />
  );
}

export function DocsCodeBlocks({
  section,
  children,
}: {
  section: DocsSection | null;
  children: React.ReactNode;
}) {
  return (
    <div style={codeBlockLabels(section)}>
      {children}
      <DocsCodeBlockCopy section={section} />
    </div>
  );
}

export function DocsFrame({
  section,
  sidebar,
  showSidebar = Boolean(section?.area),
  children,
}: {
  section: DocsSection | null;
  sidebar: React.ReactNode;
  showSidebar?: boolean;
  children: React.ReactNode;
}) {
  return (
    <DocsShell>
      <div
        className={
          section
            ? "docs-frame [--docs-area-tabs:3rem]"
            : "docs-frame"
        }
        style={codeBlockLabels(section)}
      >
        {section ? (
          <DocsAreaTabs
            root={section.root}
            areas={section.areas}
            current={section.current}
            activeSlug={section.area?.slug}
            searchItems={section.searchItems}
            ui={section.ui}
          />
        ) : null}
        <div className="mx-auto flex w-full max-w-320 flex-col md:flex-row xl:border-x xl:border-border">
          {showSidebar ? (
            <aside className="hidden md:block sticky top-[calc(var(--site-chrome,4rem)+var(--docs-area-tabs,0px))] z-30 max-md:transition-[top] max-md:duration-200 motion-reduce:transition-none md:h-[calc(100dvh-var(--site-chrome,4rem)-var(--docs-area-tabs,0px))] md:w-64 md:shrink-0 md:overflow-y-auto md:overscroll-contain md:border-r md:border-border">
              {sidebar}
            </aside>
          ) : null}
          <main className="min-w-0 flex-1">{children}</main>
        </div>
        <DocsCodeBlockCopy section={section} />
      </div>
    </DocsShell>
  );
}

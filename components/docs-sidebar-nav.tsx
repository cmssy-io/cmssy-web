"use client";

import { CmssyLink } from "./cmssy-locale";
import { type DocsArea, type DocsNavSection } from "@/lib/docs-nav";
import { fillCount, type DocsUi } from "@/lib/docs-ui";

export function DocsSidebarNav({
  area,
  current,
  sections,
  ui,
}: {
  area: DocsArea;
  current: string;
  sections: DocsNavSection[];
  ui: DocsUi;
}) {
  const count = fillCount(ui.pageCount, area.pageCount);

  const heading = (
    <div className="flex items-baseline justify-between gap-3 px-2 pb-3">
      <CmssyLink
        href={area.slug}
        className="font-heading text-[15px] font-semibold text-foreground"
      >
        {area.label}
      </CmssyLink>
      {count ? (
        <span className="font-mono text-small text-muted-foreground">
          {count}
        </span>
      ) : null}
    </div>
  );

  const links = (
    <div className="flex flex-col gap-0.5">
      {sections.map((section) => {
        const single = section.pages.length === 1 && section.pages[0].isIndex;

        if (single) {
          const page = section.pages[0];
          const isAreaIndex = page.slug === area.slug;
          return (
            <NavLink
              key={section.slug}
              href={page.slug}
              label={isAreaIndex && ui.overview ? ui.overview : page.label}
              active={current === page.slug}
            />
          );
        }

        return (
          <div
            key={section.slug}
            className="mt-5 flex flex-col gap-0.5 first:mt-0"
          >
            <span className="mb-1 px-2 text-small font-semibold text-foreground">
              {section.label}
            </span>
            {section.pages.map((page) => (
              <NavLink
                key={page.slug}
                href={page.slug}
                label={page.slug === area.slug && ui.overview ? ui.overview : page.label}
                depth={page.depth}
                active={current === page.slug}
                />
            ))}
          </div>
        );
      })}
    </div>
  );

  return (
      <nav
        aria-label={area.label}
        className="hidden pl-4 pr-4 pt-5 text-sm md:block lg:pl-6"
      >
        {heading}
        <div className="pb-6">{links}</div>
      </nav>
  );
}

const INDENT: Record<number, string> = { 2: "pl-5", 3: "pl-8" };

function NavLink({
  href,
  label,
  depth = 1,
  active,
}: {
  href: string;
  label: string;
  depth?: number;
  active: boolean;
}) {
  const indent = INDENT[Math.min(depth, 3)] ?? "pl-2";
  return (
    <CmssyLink
      href={href}
      aria-current={active ? "page" : undefined}
      className={`-ml-0.5 border-l-2 py-1.5 pr-2 ${indent} ${
        active
          ? "rounded-r-md border-elektryk bg-primary/5 font-medium text-primary"
          : "rounded-md border-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      }`}
    >
      {label}
    </CmssyLink>
  );
}

import { ChevronRight } from "lucide-react";
import { CmssyLink } from "./cmssy-locale";
import { Container } from "./container";

// The trail comes from the page's position in the CMS tree (see lib/docs-nav.ts)
// and is rendered route-level, like prev/next: move a page in the admin and the
// crumbs follow, with nothing to re-enter on the article block.
export function DocsBreadcrumbs({
  trail,
  children,
}: {
  trail: { slug: string; label: string }[];
  children?: React.ReactNode;
}) {
  // A section hub is its own root - one crumb pointing at itself says nothing.
  if (trail.length < 2) return null;

  return (
    <Container className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 max-md:has-[nav:only-child]:hidden pt-5 lg:pt-7">
      <nav
        aria-label="Breadcrumb"
        className="hidden md:flex flex-wrap items-center gap-1.5 text-small text-muted-foreground"
      >
        {trail.map((crumb, index) => {
          const isLast = index === trail.length - 1;
          return (
            <span key={crumb.slug} className="flex items-center gap-1.5">
              {isLast ? (
                <span className="font-medium text-primary" aria-current="page">
                  {crumb.label}
                </span>
              ) : (
                <CmssyLink
                  href={crumb.slug}
                  className="transition-colors hover:text-foreground"
                >
                  {crumb.label}
                </CmssyLink>
              )}
              {!isLast && (
                <ChevronRight
                  className="size-3 shrink-0 text-muted-foreground/60"
                  aria-hidden="true"
                />
              )}
            </span>
          );
        })}
      </nav>
      {children}
    </Container>
  );
}

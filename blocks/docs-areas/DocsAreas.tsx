import { ArrowUpRight, Blocks, BookOpen, Braces, FileStack, KeyRound, LayoutTemplate, Monitor, Rocket } from "lucide-react";
import { CmssyLink } from "@/components/cmssy-locale";
import type { BlockProps } from "@cmssy/react";
import { pageTitleTag } from "@/lib/page-title";
import { DocsCardBand } from "@/components/docs-card";
import type { DocsSection } from "@/lib/docs-section";
import { fillCount } from "@/lib/docs-ui";
import type { docsAreasProps } from "./block";
import { withStyle } from "@/lib/block-style";

export default function DocsAreas({
  content: rawContent,
  style,
  data,
  context,
}: BlockProps<typeof docsAreasProps, DocsSection | null>) {
  const content = withStyle(rawContent, style);
  const { fig, eyebrow, heading, description, band = "muted" } = content;
  if (!data || data.areas.length === 0) return null;

  return (
    <DocsCardBand
      band={band}
      headingAs={pageTitleTag("docs-areas", rawContent, context?.app, "h2")}
      fig={fig}
      eyebrow={eyebrow}
      heading={heading}
      description={description}
    >
      <div className="grid gap-x-12 md:grid-cols-2">
        {data.areas.map(area => {
          const icons: Record<string, typeof BookOpen> = {
            start: Rocket, blocks: Blocks, rendering: Monitor, content: FileStack,
            auth: KeyRound, api: Braces, editor: LayoutTemplate,
          };
          const Icon = icons[area.slug.split("/").pop() ?? ""] ?? BookOpen;
          return <CmssyLink key={area.slug} href={area.slug}
            className="group grid grid-cols-[auto_1fr_auto] items-baseline gap-x-4 border-t border-current/15 py-5">
            <Icon aria-hidden size={21} className="self-center text-elektryk-500"/>
            <h3 className="font-heading text-lg font-semibold tracking-tight group-hover:underline underline-offset-4">{area.label}</h3>
            <span className="flex items-center gap-2 font-mono text-xs opacity-80">
              {fillCount(data.ui.pageCount, area.pageCount)}
              <ArrowUpRight size={16} aria-hidden className="motion-safe:transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"/>
            </span>
            {area.description && <p className="col-start-2 col-span-2 mt-1 text-sm leading-relaxed opacity-75">{area.description}</p>}
          </CmssyLink>;
        })}
      </div>
    </DocsCardBand>
  );
}

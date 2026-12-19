import type { BlockProps } from "@cmssy/react";
import { getLucideIcon } from "@/components/get-lucide-icon";
import type { docsTabsProps, DocsTabsData } from "./block";
import DocsTabsClient from "./DocsTabsClient";

// Resolve arbitrary CMS icon names before the public client boundary.
export default function DocsTabs(props: BlockProps<typeof docsTabsProps, DocsTabsData>) {
  const icons = (props.content.tabs ?? []).map((tab, index) => {
    const Icon = getLucideIcon(tab.icon);
    return Icon ? <Icon key={index} className="h-4 w-4" aria-hidden="true" /> : null;
  });
  return <DocsTabsClient {...props} icons={icons} />;
}

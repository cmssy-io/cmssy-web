import {
  Info,
  Lightbulb,
  TriangleAlert,
  CircleAlert,
  FileText,
} from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { localizeHtmlLinks } from "@/lib/localize-html-links";
import { Container } from "@/components/container";
import type { DocsCalloutData, docsCalloutProps } from "./block";
import { AgentDemo } from "./AgentDemo";
import { withStyle } from "@/lib/block-style";

const calloutConfig = {
  info: {
    icon: Info,
    border: "border-l-blue-500",
    iconColor: "text-blue-600 dark:text-blue-400",
  },
  tip: {
    icon: Lightbulb,
    border: "border-l-emerald-500",
    iconColor: "text-emerald-600 dark:text-emerald-400",
  },
  warning: {
    icon: TriangleAlert,
    border: "border-l-amber-500",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  danger: {
    icon: CircleAlert,
    border: "border-l-red-500",
    iconColor: "text-red-600 dark:text-red-400",
  },
  note: {
    icon: FileText,
    border: "border-l-border",
    iconColor: "text-muted-foreground",
  },
};

export default function DocsCallout({
  content: rawContent,
  style,
  context,
  data,
}: BlockProps<typeof docsCalloutProps, DocsCalloutData>) {
  const content = withStyle(rawContent, style);
  const { type = "info", title, content: calloutContent = "" } = content;

  if (content.prompt) {
    return (
      <AgentDemo title={title} simulation={content.simulation}
        html={localizeHtmlLinks(data?.contentHtml ?? calloutContent, context?.locale)} />
    );
  }

  const config =
    calloutConfig[type as keyof typeof calloutConfig] || calloutConfig.info;
  const Icon = config.icon;

  return (
    <Container className="py-6">
      <div
        className={`max-w-[44rem] rounded-r-md border-l-[3px] bg-muted/40 py-3 pl-4 pr-5 ${config.border}`}
      >
        <div className="flex gap-3">
          <Icon className={`size-5 mt-0.5 shrink-0 ${config.iconColor}`} />
          <div className="flex-1 min-w-0">
            {title && (
              <p className="mb-1 font-semibold text-foreground">{title}</p>
            )}
            <div
              className="prose docs-prose max-w-none
              prose-p:my-1
              prose-a:text-inherit prose-a:underline
            "
              dangerouslySetInnerHTML={{
                __html: localizeHtmlLinks(
                  data?.contentHtml ?? calloutContent,
                  context?.locale,
                ),
              }}
            />
          </div>
        </div>
      </div>
    </Container>
  );
}

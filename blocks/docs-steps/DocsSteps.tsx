import styles from "./steps.module.css";
import { StepMarker } from "./StepMarker";
import { ChevronDown, Terminal } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { localizeHtmlLinks } from "@/lib/localize-html-links";
import { Container } from "../../components/container";
import { AgentPrompt } from "@/components/agent-prompt";
import type { docsStepsProps, DocsStepsData } from "./block";

export default function DocsSteps({
  content,
  context,
  data,
}: BlockProps<typeof docsStepsProps, DocsStepsData>) {
  const {
    heading,
    description,
    steps = [],
    showNumbers = true,
    connectorStyle = "line",
  } = content;

  const connectorClasses = {
    line: "border-l-2 border-border",
    dashed: "border-l-2 border-dashed border-border",
    dots: "border-l-2 border-dotted border-border",
  };

  return (
    <Container as="section" className="py-6">
      {(heading || description) && (
        <div className="mb-8">
          {heading && (
            <BlockHeading
              block="docs-steps"
              content={content}
              context={context}
              className="docs-title mb-2"
            >
              {heading}
            </BlockHeading>
          )}
          {description && (
            <p className="docs-lead">{description}</p>
          )}
        </div>
      )}
      {data?.promptHtml && content.agentPromptLabel ? (
        <details className="group mb-9 max-w-[47.5rem] rounded-xl border bg-card px-4">
          <summary className="flex cursor-pointer items-center gap-3 py-4 font-medium">
            <Terminal size={18} className="text-primary" aria-hidden/>
            {content.agentPromptLabel}
            <ChevronDown size={18} className="ml-auto group-open:rotate-180" aria-hidden/>
          </summary>
          <AgentPrompt html={data.promptHtml} className="[&_.cb_pre]:!max-h-none" />
        </details>
      ) : <AgentPrompt html={data?.promptHtml} className="mb-8" />}

      <div className="relative">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;

          return (
            <div key={index} className="relative flex gap-3 sm:gap-5">
              {/* Timeline column */}
              <div className="flex flex-col items-center shrink-0">
                <StepMarker title={step.title || String(index+1)} number={showNumbers ? index+1 : undefined}/>
                {/* Connector line */}
                {!isLast && (
                  <div
                    className={`flex-1 w-0 my-2 ${connectorClasses[connectorStyle]}`}
                  />
                )}
              </div>

              {/* Content column */}
              <div className={`flex-1 min-w-0 ${isLast ? "pb-0" : "pb-8"}`}>
                <h2 className="font-heading tracking-tight font-semibold text-xl mb-2 pt-1">
                  {step.title}
                </h2>
                {step.content && (
                  <div
                    className={`${styles.body} docs-step prose docs-prose max-w-none [overflow-wrap:anywhere]
                      prose-p:my-2
                      prose-a:text-primary prose-a:no-underline prose-a:hover:underline
                      prose-ul:my-2 prose-li:my-0
                      prose-img:rounded-lg prose-img:border prose-img:border-border
                    `}
                    dangerouslySetInnerHTML={{
                      __html: localizeHtmlLinks(
                        data?.stepsHtml?.[index] ?? step.content,
                        context?.locale,
                      ),
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Container>
  );
}

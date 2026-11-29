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
      <AgentPrompt html={data?.promptHtml} className="mb-8" />

      <div className="relative">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;

          return (
            <div key={index} className="relative flex gap-6">
              {/* Timeline column */}
              <div className="flex flex-col items-center shrink-0">
                {/* Step circle */}
                <div className="relative z-10 flex items-center justify-center size-8 rounded-full bg-primary/10 text-primary border-2 border-primary/20 font-semibold text-sm">
                  {showNumbers ? (
                    index + 1
                  ) : (
                    <div className="size-2.5 rounded-full bg-primary" />
                  )}
                </div>
                {/* Connector line */}
                {!isLast && (
                  <div
                    className={`flex-1 w-0 my-2 ${connectorClasses[connectorStyle]}`}
                  />
                )}
              </div>

              {/* Content column */}
              <div className={`flex-1 min-w-0 ${isLast ? "pb-0" : "pb-8"}`}>
                <h3 className="font-semibold text-lg mb-2 pt-0.5">
                  {step.title}
                </h3>
                {step.content && (
                  <div
                    className="docs-step prose docs-prose max-w-none
                      prose-p:my-2
                      prose-a:text-primary prose-a:no-underline prose-a:hover:underline
                      prose-ul:my-2 prose-li:my-0
                      prose-img:rounded-lg prose-img:border prose-img:border-border
                    "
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

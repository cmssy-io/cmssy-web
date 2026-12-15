"use client";

import { CmssyLink, useCmssyLocale } from "@/components/cmssy-locale";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { CmssyMark } from "@/components/cmssy-mark";
import { Container } from "@/components/container";
import { FigEyebrow } from "@/components/fig-eyebrow";
import { FigurePlate, plateNumber } from "@/components/figure-plate";
import { Reveal } from "@/components/motion/reveal";
import { LaunchDemo, demoText } from "./LaunchDemo";
import type { aiDifferentiatorProps } from "./block";

export default function AiDifferentiator({
  content,
  context,
}: BlockProps<typeof aiDifferentiatorProps>) {
  const {
    fig = "",
    eyebrow = "",
    heading = "",
    description = "",
    bullets = [],
    linkLabel = "",
    linkUrl,
    chatUser = "",
    chatReply = "",
    chatTools = [],
    chatBadge = "",
  } = content;

  const locale = useCmssyLocale()?.current;
  const language = locale as keyof typeof demoText;
  const copy = demoText[language];
  // EN and PL homepage entries predate the demo switch.
  const legacy = copy && "originalPrompt" in copy && chatUser === copy.originalPrompt;
  if (copy && (content.ardelDemo ?? legacy)) {
    return (
      <section id="ai" className="bg-ink py-section text-paper">
        <Container>
          <FigEyebrow fig={fig} label={eyebrow} dark />
          <div className="mt-4 grid items-end gap-5 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
            <BlockHeading block="ai-differentiator" content={content} context={context}
              className="font-heading text-h2 font-semibold text-balance">
              {"originalTitle" in copy && heading === copy.originalTitle ? copy.title : heading}
            </BlockHeading>
            <p className="text-lg leading-relaxed text-paper-soft">
              {"originalLead" in copy && description === copy.originalLead ? copy.lead : description}
            </p>
          </div>
          <LaunchDemo key={language} language={language} />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm">
            <span className="text-paper-dim">{copy.note}</span>
            {linkLabel && linkUrl && (
              <CmssyLink href={linkUrl} className="font-medium text-elektryk-300 hover:underline">
                {linkLabel}
              </CmssyLink>
            )}
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="atmos-aurora bg-ink py-section">
      <Container>
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <Reveal>
              <FigEyebrow fig={fig} label={eyebrow} dark />
            </Reveal>
            <Reveal index={1}>
              <BlockHeading
                block="ai-differentiator"
                content={content}
                context={context}
                className="mt-5 font-heading text-h2 font-semibold text-paper text-balance"
              >
                {heading}
              </BlockHeading>
            </Reveal>
            {description && (
              <Reveal index={2}>
                <p className="mt-4 text-lead text-paper/75">{description}</p>
              </Reveal>
            )}
            <ul className="mt-8 divide-y divide-paper/10">
              {bullets.map((b) => (
                <li key={b.strong} className="py-3 text-paper/75">
                  <span>
                    <strong className="font-semibold text-paper">
                      {b.strong}
                    </strong>{" "}
                    {b.rest}
                  </span>
                </li>
              ))}
            </ul>
            {linkLabel && linkUrl && (
              <CmssyLink
                href={linkUrl}
                className="mt-8 inline-block font-medium text-elektryk hover:underline"
              >
                {linkLabel}
              </CmssyLink>
            )}
          </div>

          <Reveal>
            <FigurePlate dark fig={plateNumber(fig, 0)}>
              <div className="flex items-center gap-2.5 border-b border-paper/10 px-4 py-3 font-mono text-caption text-paper/50">
                <CmssyMark className="h-3.5 w-auto text-paper" />
                claude · cmssy mcp
              </div>
              <div className="mcp-thread flex flex-col gap-5 p-4 sm:p-7">
                <div className="max-w-[80%] self-end rounded-[12px] rounded-br-[3px] bg-elektryk px-[15px] py-[11px] text-compact leading-normal font-medium text-ink">
                  {chatUser}
                </div>
                <div className="max-w-full self-start text-compact leading-snug text-paper-soft">
                  {chatReply}
                  {chatTools.length > 0 && (
                    <div className="mt-5 flex flex-col gap-3 font-mono text-caption leading-normal">
                      {chatTools.map((t) => {
                        const [name, ...rest] = t.call.split(" · ");
                        return (
                          <span
                            key={t.call}
                            className="flex flex-wrap items-center gap-2 text-paper-soft [overflow-wrap:anywhere]"
                          >
                            <span className="grid size-5 place-items-center rounded-full bg-mint/10 text-mint">✓</span> {name}
                            {rest.length > 0 && (
                              <span className="text-paper-dim">
                                · {rest.join(" · ")}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
                {chatBadge && (
                  <div className="border-t border-paper/10 pt-4 font-mono text-caption text-elektryk-300">
                    {chatBadge}
                  </div>
                )}
              </div>
            </FigurePlate>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

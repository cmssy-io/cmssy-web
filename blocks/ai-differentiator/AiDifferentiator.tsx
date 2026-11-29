import { CmssyLink } from "@/components/cmssy-locale";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { CmssyMark } from "@/components/cmssy-mark";
import { Container } from "@/components/container";
import { FigEyebrow } from "@/components/fig-eyebrow";
import { FigurePlate, plateNumber } from "@/components/figure-plate";
import { Reveal } from "@/components/motion/reveal";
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
                <p className="mt-4 text-lead text-paper/60">{description}</p>
              </Reveal>
            )}
            <ul className="mt-8 space-y-4">
              {bullets.map((b, i) => (
                <li key={b.strong} className="flex gap-3 text-paper/80">
                  <span
                    className={`mt-2 inline-block size-2.5 shrink-0 rounded-[3px] ${
                      i === 0 ? "bg-elektryk" : "bg-paper/25"
                    }`}
                  />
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
              <div className="flex flex-col gap-4 p-5">
                <div className="max-w-[80%] self-end rounded-[12px] rounded-br-[3px] bg-elektryk px-[15px] py-[11px] text-compact leading-normal font-medium text-ink">
                  {chatUser}
                </div>
                <div className="max-w-[88%] self-start rounded-[12px] rounded-bl-[3px] border border-white/8 bg-ink-raised px-[15px] py-[13px] text-compact leading-snug text-paper-soft">
                  {chatReply}
                  {chatTools.length > 0 && (
                    <div className="mt-3 flex flex-col gap-[7px] font-mono text-caption leading-normal">
                      {chatTools.map((t) => {
                        const [name, ...rest] = t.call.split(" · ");
                        return (
                          <span
                            key={t.call}
                            className="flex items-center gap-2 text-paper-dim"
                          >
                            <span className="text-mint">✓</span> {name}
                            {rest.length > 0 && (
                              <span className="opacity-60">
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
                  <div className="inline-flex items-center self-start rounded-lg border border-elektryk/30 bg-elektryk/12 px-3 py-2 font-mono text-caption text-elektryk-300">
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

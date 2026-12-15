import { CmssyLink } from "@/components/cmssy-locale";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "@/components/container";
import { Reveal } from "@/components/motion/reveal";
import { ClosingCta } from "./ClosingCta";
import type { ctaProps } from "./block";

function DockingMark() {
  const fuse = { animation: "cta-fuse 7s linear infinite" };
  return (
    <svg
      viewBox="-40 -40 660 790"
      className="mx-auto h-24 w-auto"
      fill="none"
      aria-hidden="true"
    >
      <rect x="0" y="190" width="360" height="520" rx="117" fill="#FAFAF8" />
      <rect x="0" y="350" width="520" height="360" rx="117" fill="#FAFAF8" />
      <rect x="60" y="410" width="260" height="240" fill="#FAFAF8" />
      <rect
        className="cta-anim"
        x="243"
        y="190"
        width="117"
        height="117"
        fill="#FAFAF8"
        opacity="0"
        style={fuse}
      />
      <rect
        className="cta-anim"
        x="403"
        y="350"
        width="117"
        height="117"
        fill="#FAFAF8"
        opacity="0"
        style={fuse}
      />
      <path
        className="cta-anim"
        d="M360 190 H403 A117 117 0 0 1 520 307 V350 H360 Z"
        fill="#00A8F0"
        opacity="0"
        style={fuse}
      />
      <rect
        className="cta-anim"
        x="420"
        y="0"
        width="160"
        height="160"
        rx="36"
        fill="#00A8F0"
        style={{
          animation: "cta-dock 7s cubic-bezier(0.45, 0, 0.2, 1) infinite",
        }}
      />
    </svg>
  );
}

export default function Cta({ content, context }: BlockProps<typeof ctaProps>) {
  if (content.closing || context?.page?.slug === "/") return <ClosingCta content={content} context={context} />;

  const {
    badgeText,
    heading,
    headingLine2,
    description,
    primaryButtonText,
    primaryButtonUrl,
    secondaryButtonText,
    secondaryButtonUrl,
  } = content;

  return (
    <section className="atmos-spot bg-ink py-section">
      <div className="atmos-lattice" />
      <Container className="max-w-3xl text-center">
        <Reveal>
          <DockingMark />
        </Reveal>
        {badgeText && (
          <Reveal index={1}>
            <span className="mt-8 inline-block rounded-full border border-paper/15 px-3 py-1 font-mono text-label tracking-[0.14em] text-paper/60 uppercase">
              {badgeText}
            </span>
          </Reveal>
        )}
        <Reveal index={2}>
          <BlockHeading
            block="cta"
            content={content}
            context={context}
            className="mt-5 font-heading text-h2 font-semibold text-paper text-balance"
          >
            {heading}
            {headingLine2 && (
              <>
                {" "}
                <span className="text-elektryk">{headingLine2}</span>
              </>
            )}
          </BlockHeading>
        </Reveal>
        {description && (
          <Reveal index={3}>
            <p className="mx-auto mt-5 max-w-xl text-lead text-paper/60">
              {description}
            </p>
          </Reveal>
        )}
        <Reveal
          index={4}
          className="mt-9 flex flex-wrap items-center justify-center gap-4"
        >
          {primaryButtonText && (
            <CmssyLink
              href={primaryButtonUrl || "#"}
              className="rounded-lg bg-elektryk px-7 py-3 text-base font-semibold text-ink transition-colors hover:bg-elektryk/85"
            >
              {primaryButtonText}
            </CmssyLink>
          )}
          {secondaryButtonText && (
            <CmssyLink
              href={secondaryButtonUrl || "#"}
              className="rounded-lg border border-paper/20 px-7 py-3 text-base font-medium text-paper/85 transition-colors hover:border-paper/40"
            >
              {secondaryButtonText}
            </CmssyLink>
          )}
        </Reveal>
      </Container>
    </section>
  );
}

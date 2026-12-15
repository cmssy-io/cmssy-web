import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { BlockProps } from "@cmssy/react";
import { CmssyLink } from "@/components/cmssy-locale";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "@/components/container";
import type { ctaProps } from "./block";
import { Assembly } from "./Assembly";
import css from "./closing.module.css";

type Props = Pick<BlockProps<typeof ctaProps>, "content" | "context">;

export function ClosingCta({ content, context }: Props) {
  const { badgeText, heading, headingLine2, description, primaryButtonText,
    primaryButtonUrl, secondaryButtonText, secondaryButtonUrl } = content;
  return (
    <section id="get-started" className={css.closing}>
      <Container>
        <div className={css.layout}>
          <div className={css.copy}>
            <BlockHeading block="cta" content={content} context={context} className={css.title}>
              {heading} {headingLine2 && <span>{headingLine2}</span>}
            </BlockHeading>
            {description && <p>{description}</p>}
            <div className={css.actions}>
              {primaryButtonText && primaryButtonUrl && (
                <CmssyLink className={css.primary} href={primaryButtonUrl}>
                  {primaryButtonText}<ArrowRight size={19} aria-hidden="true" />
                </CmssyLink>
              )}
              {secondaryButtonText && secondaryButtonUrl && (
                <CmssyLink className={css.secondary} href={secondaryButtonUrl}>
                  {secondaryButtonText}<ArrowUpRight size={17} aria-hidden="true" />
                </CmssyLink>
              )}
            </div>
            {badgeText && <small>{badgeText}</small>}
          </div>
          <Assembly />
        </div>
      </Container>
    </section>
  );
}

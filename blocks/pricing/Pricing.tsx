"use client";

import { useState } from "react";
import { ArrowRight, Check, Clock3 } from "lucide-react";
import { CmssyLink, useCmssyLocale } from "@/components/cmssy-locale";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "@/components/container";
import { FigEyebrow } from "@/components/fig-eyebrow";
import type { pricingProps } from "./block";
import { annualSaving, billingLabels } from "./billing";
import { PlanMark } from "./PlanMark";
import css from "./pricing.module.css";

function Feature({ text }: { text: string }) {
  return text.split(/(\+?\d+(?:[.,]\d+)?(?:\s?(?:GB|MB|TB|mln|M|\$))?)/g).map((part, i) =>
    i % 2 ? <b key={i}>{part}</b> : part
  );
}

export default function Pricing({ content, context }: BlockProps<typeof pricingProps>) {
  const {
    fig = "", eyebrow = "", heading = "", description, trialNotice,
    popularBadgeText, annualDiscountLabel, plans = [],
  } = content;
  const [annual, setAnnual] = useState(true);
  const [monthlyLabel, savingLabel] = billingLabels(useCmssyLocale()?.current);
  const trial = plans.some(plan => plan.name === "Pro")
    ? trialNotice?.match(/^[^.]*\bPro\b[^.]*\.\s+/)?.[0]
    : undefined;
  const notice = trialNotice?.slice(trial?.length ?? 0);
  const switchable = annualDiscountLabel && plans.some(plan => plan.priceMonthly);
  const [annualLabel, discount] = (annualDiscountLabel ?? "").split(/\s*·\s*/, 2);

  return (
    <section id="pricing" className="bg-background py-section text-foreground">
      <Container>
        <FigEyebrow fig={fig} label={eyebrow} />
        <div className={css.intro}>
          <div>
            <BlockHeading block="pricing" content={content} context={context}
              className="font-heading text-h2 font-semibold text-balance">
              {heading}
            </BlockHeading>
            {description && <p className="mt-4 text-lead text-muted-foreground">{description}</p>}
          </div>
          {switchable && (
            <div className={css.billing} role="group" aria-label={eyebrow || heading} data-annual={annual}>
              <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>{monthlyLabel}</button>
              <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>
                {annualLabel}{discount && <span>{discount}</span>}
              </button>
            </div>
          )}
        </div>

        <div className={css.grid}>
          {plans.map((plan, index) => {
            const monthly = switchable && !annual && plan.priceMonthly;
            const price = monthly || plan.price;
            const period = monthly ? plan.periodMonthly : plan.period;
            const saving = annual && annualSaving(plan.price, plan.priceMonthly, plan.period);
            return (
              <article key={plan.name} className={css.plan} data-popular={!!plan.popular}>
                <header>
                  <PlanMark level={Math.min(index, 2)} />
                  <h3>{plan.name}</h3>
                  {plan.popular && popularBadgeText && <span>{popularBadgeText}</span>}
                </header>
                <p>{plan.description}</p>
                <div className={css.rate} aria-live="polite" aria-atomic="true">
                  <div key={price}>
                    <strong>{price}</strong>
                    {saving && (
                      <span>
                        <s><span className="sr-only">{monthlyLabel} </span>{plan.priceMonthly}</s>
                        {savingLabel.replace("$n", () => saving)}
                      </span>
                    )}
                  </div>
                  {period && <small>{period}</small>}
                </div>
                <CmssyLink href={plan.href || "#"} className={css.action}>
                  {plan.cta}<ArrowRight size={17} aria-hidden="true" />
                </CmssyLink>
                <div className={css.details}>
                  {trial && plan.name === "Pro" && (
                    <div className={css.trial}><Clock3 size={15} aria-hidden="true" />{trial}</div>
                  )}
                  <ul>
                    {(plan.features ?? []).map(f => (
                      <li key={f.feature}>
                        <Check size={16} aria-hidden="true" />
                        <span><Feature text={f.feature} /></span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
        {notice && <p className={css.notice}>{notice}</p>}
      </Container>
    </section>
  );
}

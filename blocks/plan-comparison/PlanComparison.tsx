"use client";

import { useState, type CSSProperties } from "react";
import { Check, ChevronDown } from "lucide-react";
import { PlanMark } from "../pricing/PlanMark";
import css from "./comparison.module.css";
import type { BlockProps } from "@cmssy/react";
import { BlockHeading } from "@/components/block-heading";
import { Container } from "@/components/container";
import { FigEyebrow } from "@/components/fig-eyebrow";
import { findPlan, type Plan } from "@/lib/plans";
import type { DeliveryLimits } from "@/lib/limits";
import type { planComparisonProps } from "./block";

import { cell, type Labels } from "./cells";

export default function PlanComparison({
  content,
  context,
  data,
}: BlockProps<
  typeof planComparisonProps,
  { plans?: Plan[] | null; delivery?: DeliveryLimits | null }
>) {
  const {
    fig = "",
    eyebrow = "",
    heading = "",
    description = "",
    unlimitedLabel = "",
    includedLabel = "",
    excludedLabel = "",
    columns = [],
    rows = [],
    footnote = "",
    rateLimitLabel = "",
    rateLimitUnit = "",
    rateLimitNote = "",
  } = content;

  const [differences, setDifferences] = useState(false);
  const served = data?.plans ?? null;
  const delivery = data?.delivery ?? null;
  const shown = columns
    .map((column) => ({
      ...column,
      plan: findPlan(served, column.planId ?? ""),
    }))
    .filter((column): column is typeof column & { plan: Plan } =>
      Boolean(column.plan),
    );

  if (shown.length === 0) return null;

  const labels: Labels = {
    unlimited: unlimitedLabel,
    included: includedLabel,
    excluded: excludedLabel,
  };

  const metrics = rows.map(row => ({
    ...row,
    values: shown.map(({plan}) => cell(plan.limits, row.metric ?? "", labels) ?? labels.excluded),
  }));
  const filtered = metrics.filter(row => new Set(row.values).size > 1);
  const canFilter = content.differenceLabel && filtered.length > 0 && filtered.length < metrics.length;

  return (
    <section id="comparison" className="bg-background pb-section text-foreground">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6 border-t pt-14">
          <div className="max-w-2xl">
            <FigEyebrow fig={fig} label={eyebrow} />
            <BlockHeading block="plan-comparison" content={content} context={context}
              className="font-heading mt-4 text-h2 font-semibold text-balance">
              {heading}
            </BlockHeading>
            {description && <p className="mt-4 text-lead text-muted-foreground">{description}</p>}
          </div>
          {canFilter && (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
              <input type="checkbox" className="peer sr-only" checked={differences}
                onChange={event => setDifferences(event.target.checked)} />
              <span className={css.switch} aria-hidden="true" />
              {content.differenceLabel}
            </label>
          )}
        </div>
        <table style={{ "--columns": shown.length } as CSSProperties} className={css.table} aria-label={heading}>
          <thead>
            <tr>
              <th scope="col">{content.metricLabel}</th>
              {shown.map(column => (
                <th scope="col" key={column.planId}>
                  <span><PlanMark level={column.planId === "pro" ? 1 : column.planId === "enterprise" ? 2 : 0} />
                    {column.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(differences && canFilter ? filtered : metrics).map(row => (
              <tr key={row.metric}>
                <th scope="row">{row.label}</th>
                {row.values.map((value,i) => (
                  <td key={shown[i].planId}>
                    {value && value === labels.included
                      ? <><Check aria-hidden="true" size={18}/><span className="sr-only">{value}</span></>
                      : value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {delivery && rateLimitLabel && (
          <p className="mx-auto mt-6 max-w-prose text-center text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">
              {rateLimitLabel}:
            </span>{" "}
            <span className="tabular-nums">
              {delivery.perWorkspacePerMinute.toLocaleString(
                context?.locale.current,
              )}
            </span>{" "}
            {rateLimitUnit}
            {rateLimitNote && <> · {rateLimitNote}</>}
          </p>
        )}

        {footnote && (content.detailLabel ? (
          <details className="group border-b py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
              {content.detailLabel}
              <ChevronDown className="shrink-0 group-open:rotate-180 motion-safe:transition-transform" size={18} />
            </summary>
            <p className="mt-4 max-w-prose leading-relaxed text-muted-foreground">{footnote}</p>
          </details>
        ) : <p className="mt-4 text-muted-foreground">{footnote}</p>)}
      </Container>
    </section>
  );
}

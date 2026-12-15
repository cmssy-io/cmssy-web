const labels = {
  en: ["Monthly", "Save $n a year"],
  pl: ["Miesięcznie", "$n mniej rocznie"],
  fr: ["Mensuel", "Économisez $n par an"],
  es: ["Mensual", "Ahorra $n al año"],
  de: ["Monatlich", "Spare $n pro Jahr"],
};

export function billingLabels(locale?: string) {
  return labels[locale as keyof typeof labels] ?? labels.en;
}

// CMS prices are free text. Only calculate for matching whole-dollar rates
// when the actual yearly invoice in the description confirms the rate.
export function annualSaving(price?: string, monthly?: string, period?: string) {
  if (!price || !monthly || !period) return;
  const usd = /^(?:\$(\d+)|(\d+)\s*\$)$/;
  const rate = price.match(usd);
  const base = monthly.match(usd);
  if (!rate || !base) return;
  const yearly = Number(rate[1] ?? rate[2]) * 12;
  const saved = Number(base[1] ?? base[2]) * 12 - yearly;
  const invoice = period.match(/\(([^)]+)\)/)?.[1].replace(/[.,](?=\d{3}\s*\$?\/)|\s/g, "");
  if (!invoice || !Number.isSafeInteger(saved) || saved <= 0 ||
    !invoice.startsWith(rate[1] ? `$${yearly}/` : `${yearly}$/`)) return;
  return price.replace(/\d+/, String(saved));
}

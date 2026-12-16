export type SupportedLocale = "es" | "en";

export const DEFAULT_CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "EUR";
export const DEFAULT_NUMBER_LOCALE =
  process.env.NEXT_PUBLIC_LOCALE || "es-ES";

export function formatCurrency(
  cents: number,
  locale: SupportedLocale = "es"
): string {
  const amount = (Number.isFinite(cents) ? cents : 0) / 100;
  const intlLocale = locale === "en" ? "es-ES" : DEFAULT_NUMBER_LOCALE;
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: DEFAULT_CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTime(
  value: string | Date,
  locale: SupportedLocale = "es"
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

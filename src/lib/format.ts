export type SupportedLocale = "es" | "en";

export const DEFAULT_CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "COP";
export const DEFAULT_NUMBER_LOCALE =
  process.env.NEXT_PUBLIC_LOCALE || "es-CO";

export function formatCurrency(
  cents: number,
  locale: SupportedLocale = "es"
): string {
  const amount = (Number.isFinite(cents) ? cents : 0) / 100;
  const intlLocale = locale === "en" ? "es-CO" : DEFAULT_NUMBER_LOCALE;
  const isCop = DEFAULT_CURRENCY === "COP";
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: DEFAULT_CURRENCY,
    minimumFractionDigits: isCop ? 0 : 2,
    maximumFractionDigits: isCop ? 0 : 2,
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

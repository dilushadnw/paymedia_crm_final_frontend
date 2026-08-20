const DEFAULT_CURRENCY = "LKR";

export const normalizeCurrencyCode = (currency?: string) => {
  const code = (currency || DEFAULT_CURRENCY).trim().toUpperCase();
  return /^[A-Z]{3}$/.test(code) ? code : DEFAULT_CURRENCY;
};

export const formatCurrency = (
  value?: number,
  currency?: string,
  options?: Intl.NumberFormatOptions
) => {
  const code = normalizeCurrencyCode(currency);
  const amount = value ?? 0;
  const numStr = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: options?.minimumFractionDigits !== undefined ? options.minimumFractionDigits : 2,
    maximumFractionDigits: options?.maximumFractionDigits !== undefined ? options.maximumFractionDigits : 2,
  }).format(amount);
  return `${code} ${numStr}`;
};

export const formatCompactCurrency = (value?: number, currency?: string) => {
  const amount = value ?? 0;
  const code = normalizeCurrencyCode(currency);
  if (Math.abs(amount) >= 1_000_000) return `${code} ${(amount / 1_000_000).toFixed(1)}M`;
  if (Math.abs(amount) >= 1_000) return `${code} ${(amount / 1_000).toFixed(0)}K`;
  return formatCurrency(amount, code);
};

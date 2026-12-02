export interface CurrencySpec {
  code: string;
  symbol: string;
  name: string;
  rateFromUsd: number;
  decimals: number;
}

export const SUPPORTED_CURRENCIES: CurrencySpec[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', rateFromUsd: 1, decimals: 2 },
  { code: 'EGP', symbol: 'E£', name: 'Egyptian Pound', rateFromUsd: 49.5, decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', rateFromUsd: 0.92, decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', rateFromUsd: 0.79, decimals: 2 },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', rateFromUsd: 3.75, decimals: 2 },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', rateFromUsd: 3.67, decimals: 2 },
  { code: 'KWD', symbol: 'KWD ', name: 'Kuwaiti Dinar', rateFromUsd: 0.31, decimals: 2 },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', rateFromUsd: 1.39, decimals: 2 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rateFromUsd: 1.53, decimals: 2 },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', rateFromUsd: 34.4, decimals: 2 },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', rateFromUsd: 5.75, decimals: 2 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', rateFromUsd: 84.4, decimals: 2 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rateFromUsd: 154, decimals: 0 },
  { code: 'CHF', symbol: 'CHF ', name: 'Swiss Franc', rateFromUsd: 0.88, decimals: 2 },
  { code: 'MAD', symbol: 'MAD ', name: 'Moroccan Dirham', rateFromUsd: 9.9, decimals: 2 },
];

export const PREFERRED_CURRENCY_STORAGE_KEY = 'haven_preferred_currency';

export function getCurrencySpec(code?: string | null): CurrencySpec {
  const upper = (code || 'USD').trim().toUpperCase();
  const found = SUPPORTED_CURRENCIES.find((c) => c.code === upper);
  if (found) return found;
  if (/^[A-Z]{3}$/.test(upper)) {
    return {
      code: upper,
      symbol: `${upper} `,
      name: upper,
      rateFromUsd: 1,
      decimals: 2,
    };
  }
  return SUPPORTED_CURRENCIES[0];
}

export function convertUsdCentsToCurrency(usdCents: number, currencyCode?: string | null): {
  currency: string;
  unitAmount: number;
  display: string;
} {
  const spec = getCurrencySpec(currencyCode);
  const usdValue = usdCents / 100;
  const converted = usdValue * spec.rateFromUsd;
  const factor = Math.pow(10, spec.decimals);
  const unitAmount = Math.max(1, Math.round(converted * factor));
  const displayAmount = unitAmount / factor;

  try {
    const formatted = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: spec.code,
      minimumFractionDigits: spec.decimals,
      maximumFractionDigits: spec.decimals,
    }).format(displayAmount);
    return { currency: spec.code, unitAmount, display: formatted };
  } catch {
    return {
      currency: spec.code,
      unitAmount,
      display: `${spec.symbol}${displayAmount.toFixed(spec.decimals)}`,
    };
  }
}

export function loadSavedCurrency(): string {
  if (typeof window === 'undefined') return 'USD';
  const saved = window.localStorage.getItem(PREFERRED_CURRENCY_STORAGE_KEY);
  return saved && /^[A-Z]{3}$/.test(saved) ? saved : 'USD';
}

export function savePreferredCurrency(code: string): string {
  const clean = code.trim().toUpperCase();
  const valid = /^[A-Z]{3}$/.test(clean) ? clean : 'USD';
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(PREFERRED_CURRENCY_STORAGE_KEY, valid);
  }
  return valid;
}

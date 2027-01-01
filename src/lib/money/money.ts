import {
  APP_CURRENCY,
  APP_CURRENCY_SYMBOL,
  APP_LOCALE,
} from "@/constants/app/app.constants";

export const MAX_AMOUNT = 1_000_000_000_000;

const wholeFormat = new Intl.NumberFormat(APP_LOCALE, {
  style: "currency",
  currency: APP_CURRENCY,
  maximumFractionDigits: 0,
});

const exactFormat = new Intl.NumberFormat(APP_LOCALE, {
  style: "currency",
  currency: APP_CURRENCY,
  minimumFractionDigits: 2,
});

export function formatMoney(amount: number) {
  const format = amount % 100 === 0 ? wholeFormat : exactFormat;
  return format.format(amount / 100);
}

export function formatCompactMoney(amount: number) {
  const rupees = amount / 100;
  const scales = [
    [10_000_000, "Cr"],
    [100_000, "L"],
    [1_000, "k"],
  ] as const;

  for (const [size, suffix] of scales) {
    if (Math.abs(rupees) >= size) {
      return `${APP_CURRENCY_SYMBOL}${Number((rupees / size).toFixed(1))}${suffix}`;
    }
  }

  return `${APP_CURRENCY_SYMBOL}${Math.round(rupees)}`;
}

export function parseMoney(value: string) {
  const match = /^(\d+)?(?:\.(\d{0,2}))?$/.exec(value.replace(/[,\s]/g, ""));

  if (!match || (!match[1] && !match[2])) {
    return null;
  }

  const amount =
    Number(match[1] ?? 0) * 100 + Number((match[2] ?? "").padEnd(2, "0"));

  return amount <= MAX_AMOUNT ? amount : null;
}

export function toMoneyInput(amount: number) {
  return amount % 100 === 0 ? String(amount / 100) : (amount / 100).toFixed(2);
}

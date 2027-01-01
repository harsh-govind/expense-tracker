import { APP_CURRENCY_SYMBOL } from "@/constants/app/app.constants";

const AMOUNT = new RegExp(
  `([-−]?${APP_CURRENCY_SYMBOL}-?\\d(?:[\\d,]*\\d)?(?:\\.\\d+)?(?:Cr|L|k)?)`,
);

export function splitAmounts(text: string) {
  return text
    .split(AMOUNT)
    .map((part, index) => ({ text: part, isAmount: index % 2 === 1 }))
    .filter((part) => part.text);
}

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(amount: number | string, symbol = "Rs") {
  const value = typeof amount === "string" ? Number(amount) : amount;
  return `${symbol} ${value.toLocaleString("en-PK", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function monthName(month: number) {
  return new Date(2000, month - 1, 1).toLocaleString("en", { month: "long" });
}

export function padNumber(value: number, size = 4) {
  return String(value).padStart(size, "0");
}

export function toNumber(value: { toString(): string } | number | string | null | undefined) {
  if (value == null) return 0;
  return Number(value);
}

/**
 * Money helpers. Money is always a decimal string (never a float), except
 * amount_minor which is an integer of minor units. Safe for client use.
 */

/** "12500.50" -> 1250050n using BigInt, no floating point. */
export function decimalToMinor(decimal: string | null | undefined): bigint {
  if (!decimal) return 0n;
  const [wholePart, fracPart = ""] = decimal.split(".");
  const frac = (fracPart + "00").slice(0, 2);
  return BigInt(wholePart) * 100n + BigInt(frac);
}

/** 1250050n -> "12500.50" */
export function minorToDecimal(minor: bigint): string {
  const negative = minor < 0n;
  const abs = negative ? -minor : minor;
  const whole = abs / 100n;
  const frac = abs % 100n;
  const s = `${whole}.${frac.toString().padStart(2, "0")}`;
  return negative ? `-${s}` : s;
}

/** Display-only formatting, e.g. NGN -> ₦. */
export function formatMoney(decimal: string | null | undefined, currency: string): string {
  if (decimal === null || decimal === undefined || decimal === "") {
    return "Price on request";
  }
  const value = Number(decimal);
  if (!Number.isFinite(value)) return "Price on request";
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toLocaleString()}`;
  }
}

/** nightlyRate (decimal string) x nights x rooms -> decimal string. */
export function estimateStay({
  nightlyRate,
  nights,
  rooms,
}: {
  nightlyRate: string;
  nights: number;
  rooms: number;
}): string {
  const totalMinor = decimalToMinor(nightlyRate) * BigInt(Math.max(0, nights)) * BigInt(Math.max(0, rooms));
  return minorToDecimal(totalMinor);
}

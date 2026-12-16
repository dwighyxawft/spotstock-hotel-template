/**
 * Guest input normalization. A guest is identified by the combination of
 * (email, phone, nameKey); all three must be normalized deterministically.
 */

export class GuestValidationError extends Error {
  field: string;
  constructor(message: string, field: string) {
    super(message);
    this.name = "GuestValidationError";
    this.field = field;
  }
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeName(raw: string): { name: string; nameKey: string } {
  const normalized = raw
    .normalize("NFKC")
    .replace(/[\t\n\r\u00A0\u200B-\u200D\uFEFF]/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();

  if (normalized.length < 2 || normalized.length > 255) {
    throw new GuestValidationError("Please enter your full name.", "name");
  }

  // Capitalize each word, including after hyphens and apostrophes.
  const name = normalized.replace(/(^|[\s'’-])(\p{L})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
  return { name, nameKey: name.toLowerCase() };
}

export function normalizeEmail(raw: string): string {
  const email = raw.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 255) {
    throw new GuestValidationError("Please enter a valid email address.", "email");
  }
  return email;
}

export function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) {
    digits = `234${digits.slice(1)}`;
  }
  if (digits.length < 7 || digits.length > 32) {
    throw new GuestValidationError("Please enter a valid phone number.", "phone");
  }
  return digits;
}

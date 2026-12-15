import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';

export const PHONE_COUNTRIES = getCountries();
export const hasCallingCode = (country: string): country is CountryCode => PHONE_COUNTRIES.includes(country as CountryCode);
export const callingCode = (country: CountryCode) => `+${getCountryCallingCode(country)}`;

export function internationalPhone(input: string, country: CountryCode): string {
  const value = input.trim();
  if (!value) return '';
  // Preserve invalid input for validation instead of silently extracting a number
  // from arbitrary text or discarding a pasted extension.
  if (!/^[+\d\s().-]+$/.test(value)) return value;
  const parsed = parsePhoneNumberFromString(value, { defaultCountry: country, extract: false });
  if (parsed) return parsed.number;
  if (value.startsWith('+')) return value.replace(/[\s().-]/g, '');
  return `${callingCode(country)}${value.replace(/[\s().-]/g, '')}`;
}

export function pastedPhone(input: string) {
  if (!input.trim().startsWith('+') || !/^[+\d\s().-]+$/.test(input.trim())) return null;
  const parsed = parsePhoneNumberFromString(input, { extract: false });
  return parsed?.country ? { country: parsed.country, national: parsed.nationalNumber, international: parsed.number } : null;
}

export type { CountryCode };

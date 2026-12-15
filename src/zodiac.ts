import { z } from 'zod';

/**
 * The twelve signs (`v0.46.0`, `AURAT-0276`), uppercase like `AdvisorCategory`.
 * The same values the app's horoscope and the web quiz already use — never
 * renamed: clients key their names and images by them.
 */
export const ZODIAC_SIGNS = [
  'ARIES',
  'TAURUS',
  'GEMINI',
  'CANCER',
  'LEO',
  'VIRGO',
  'LIBRA',
  'SCORPIO',
  'SAGITTARIUS',
  'CAPRICORN',
  'AQUARIUS',
  'PISCES',
] as const;
export const ZodiacSign = z.enum(ZODIAC_SIGNS);
export type ZodiacSign = z.infer<typeof ZodiacSign>;

/** A day of the year without a year: `[month, day]`, January = 1. */
export type ZodiacMonthDay = readonly [month: number, day: number];

/**
 * The first and last day of each sign, both inclusive — the table the app
 * (`AURAT-0039`) and the web quiz (`AURAT-0238`) carry. One table, because two
 * implementations of the boundaries would disagree on the cusps without anyone
 * noticing. Capricorn runs over the new year.
 */
export const ZODIAC_SIGN_DATES: Readonly<
  Record<ZodiacSign, { from: ZodiacMonthDay; to: ZodiacMonthDay }>
> = {
  ARIES: { from: [3, 21], to: [4, 19] },
  TAURUS: { from: [4, 20], to: [5, 20] },
  GEMINI: { from: [5, 21], to: [6, 20] },
  CANCER: { from: [6, 21], to: [7, 22] },
  LEO: { from: [7, 23], to: [8, 22] },
  VIRGO: { from: [8, 23], to: [9, 22] },
  LIBRA: { from: [9, 23], to: [10, 22] },
  SCORPIO: { from: [10, 23], to: [11, 21] },
  SAGITTARIUS: { from: [11, 22], to: [12, 21] },
  CAPRICORN: { from: [12, 22], to: [1, 19] },
  AQUARIUS: { from: [1, 20], to: [2, 18] },
  PISCES: { from: [2, 19], to: [3, 20] },
};

const dayOfYear = ([month, day]: ZodiacMonthDay): number => month * 100 + day;

/**
 * The sign of a birth date (`YYYY-MM-DD`, as `BirthDate` and the profile carry
 * it), or `null` for anything that is not one — a timestamp, a month 13, a
 * 31 April. 29 February is a Pisces.
 */
export function zodiacSignOf(birthDate: string): ZodiacSign | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) {
    return null;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  const at = dayOfYear([month, day]);
  for (const sign of ZODIAC_SIGNS) {
    const from = dayOfYear(ZODIAC_SIGN_DATES[sign].from);
    const to = dayOfYear(ZODIAC_SIGN_DATES[sign].to);
    const within = from <= to ? at >= from && at <= to : at >= from || at <= to;
    if (within) {
      return sign;
    }
  }
  return null;
}

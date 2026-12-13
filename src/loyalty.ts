import { z } from 'zod';

/**
 * Moon levels (`AURAF-0025`, `AURAT-0248`): the more a person topped up in the
 * last 30 days, the fuller their moon — 8 levels, each a discount on every
 * session and extension. A level rises at once and wanes one step a week once
 * the 30-day sum no longer holds it.
 *
 * The thresholds and percentages are the BFF's policy and travel only as
 * figures in `WalletLoyalty` — a client never keeps its own copy of the ladder.
 * Names of the phases are the client's to translate; the wire carries keys.
 */

/**
 * The level keys, level 1 first. `WalletLoyalty.key` is one of these today, but
 * typed as a plain string so that a key added or renamed later cannot break
 * parsing the wallet in a released client — an unknown one is shown without a
 * name.
 */
export const LOYALTY_LEVEL_KEYS = [
  'new_moon',
  'young_moon',
  'waxing_crescent',
  'first_quarter',
  'waxing_gibbous',
  'bright_gibbous',
  'almost_full',
  'full_moon',
] as const;
export type LoyaltyLevelKey = (typeof LOYALTY_LEVEL_KEYS)[number];

/**
 * One forecast step down: on `at` the discount goes from `pct` to `nextPct`
 * (0 at the bottom). `ordinal` numbers it within its wane, from 1 — a wane
 * begins when the 30-day sum drops below what held the level, and ends with a
 * rise, at zero, or when the sum holds the level again. The app reminds before
 * `ordinal ≤ 3` only, so reinstalling mid-wane adds nothing.
 */
export const LoyaltyStepDown = z.object({
  /** ISO 8601. */
  at: z.string(),
  pct: z.number().int().min(1).max(100),
  nextPct: z.number().int().min(0).max(100),
  ordinal: z.number().int().min(1),
});
export type LoyaltyStepDown = z.infer<typeof LoyaltyStepDown>;

/** One level of the ladder, 1 to the top — `WalletLoyalty.levels` and `next`. */
export const LoyaltyLevel = z.object({
  level: z.number().int().min(1),
  key: z.string().min(1),
  /** Topped up in the last 30 days that reaches it; the gap is `thresholdMinor − paid30dMinor`. */
  thresholdMinor: z.number().int().positive(),
  pct: z.number().int().min(1).max(100),
});
export type LoyaltyLevel = z.infer<typeof LoyaltyLevel>;

/** The level above the current one — for "$N more to First Quarter". */
export const LoyaltyNextLevel = LoyaltyLevel;
export type LoyaltyNextLevel = LoyaltyLevel;

/**
 * `WalletResponse.loyalty` (`v0.40.0`). Absent while the program is not
 * launched on that server — the client shows nothing then.
 */
export const WalletLoyalty = z.object({
  /** 0 — no moon yet; 1–8 — `LOYALTY_LEVEL_KEYS[level − 1]`. */
  level: z.number().int().min(0),
  /** Null at level 0. */
  key: z.string().min(1).nullable(),
  /** The level's discount; 0 at level 0. Prices themselves come from the server. */
  pct: z.number().int().min(0).max(100),
  /** Topped up in the last 30 days, net of refunds and disputes, promo credit excluded. */
  paid30dMinor: z.number().int(),
  /** Null at the top level. */
  next: LoyaltyNextLevel.nullable(),
  /**
   * Every level, 1 to the top, by ascending `level`; level 0 is not listed.
   * The same table that computes the level, so a client draws the ladder from
   * this alone and keeps no copy of its own (`v0.41.0`). Absent from an older
   * server.
   */
  levels: z.array(LoyaltyLevel).optional(),
  /**
   * ISO 8601 — when the level steps down **if no new top-up comes**: a
   * forecast, set while the level is above 0, also while the 30-day sum still
   * holds it. Equal to `stepDowns[0].at`; null when `stepDowns` is empty — at
   * level 0, and in the rare case the forecast stops at a rise (a refund with
   * no linked top-up leaving the window).
   */
  stepDownAt: z.string().nullable(),
  /**
   * The same forecast, every step down to zero — or up to a rise, where it
   * stops (see `stepDownAt`); empty at level 0.
   */
  stepDowns: z.array(LoyaltyStepDown),
  /**
   * False when the person objected to offers (`AURAT-0243`): the app then
   * schedules no wane reminders and removes the ones it has.
   */
  remindersAllowed: z.boolean(),
  /**
   * ISO 8601 — the last **rise** to the current level, for the one-time
   * congratulation; null when the current level is the result of a wane, so a
   * step down is never congratulated. Not earlier than the program's launch.
   */
  reachedAt: z.string().nullable(),
  /** Spent on sessions in the last 30 days: charges minus cancellation refunds. */
  spent30dMinor: z.number().int(),
});
export type WalletLoyalty = z.infer<typeof WalletLoyalty>;

/**
 * FCM `data` of the silent wallet ping (Android only): the BFF sends it when
 * the wane forecast or the right to remind changed without the app — a top-up
 * on any rail (another device of the same account included), a refund or
 * dispute and their reversals, an objection to offers and its withdrawal.
 *
 * It carries everything the handler needs, so a headless handler never goes to
 * the network: `remindersAllowed: false` — remove every moon reminder;
 * otherwise reschedule them from `stepDowns`. FCM data values are strings,
 * hence `'true' | 'false'` and a JSON string; parsing yields the typed values.
 * A client built before this ping drops it as an unknown `type`.
 */
export const WalletChangedPushData = z.object({
  type: z.literal('wallet.changed'),
  remindersAllowed: z.enum(['true', 'false']).transform((value) => value === 'true'),
  stepDowns: z
    .string()
    .max(4000)
    .transform((raw, ctx) => {
      try {
        return JSON.parse(raw) as unknown;
      } catch {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'stepDowns must be a JSON array' });
        return z.NEVER;
      }
    })
    .pipe(z.array(LoyaltyStepDown).max(8)),
});
/** What the handler works with, after parsing. */
export type WalletChangedPushData = z.output<typeof WalletChangedPushData>;
/** What travels in FCM `data`. */
export type WalletChangedPushWire = z.input<typeof WalletChangedPushData>;

/** Builds the FCM `data` of the ping — the one encoding both sides share. */
export function toWalletChangedPushWire(input: {
  remindersAllowed: boolean;
  stepDowns: readonly LoyaltyStepDown[];
}): WalletChangedPushWire {
  return {
    type: 'wallet.changed',
    remindersAllowed: input.remindersAllowed ? 'true' : 'false',
    stepDowns: JSON.stringify(input.stepDowns),
  };
}

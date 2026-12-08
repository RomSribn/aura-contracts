import { z } from 'zod';

import { LANGUAGES } from './language';

/**
 * Ad attribution on the web (`AURAI-0015` §4, §10 D1 = W1; BFF `AURAT-0227`,
 * web `AURAT-0228`): the cookie banner every visitor sees, where the person
 * came from, and the Meta Conversions API events the server sends for those
 * who accepted.
 *
 * Until the person presses "Accept" the web loads no pixel and keeps no UTM or
 * click id. The server stores the choice either way, and everything else only
 * after "Accept".
 *
 * The web sends `AdAttribution`:
 *
 * - to `POST /v1/me/ad-attribution` right after a sign-in, when a choice has
 *   already been made, and on every choice of a signed-in person — in the
 *   banner, in "Cookie settings", on withdrawal. With no choice made it sends
 *   nothing;
 * - inside `CardTopUpRequest.adAttribution`, with every new card attempt.
 *
 * The pixel and the server send the same events under the same `event_id`, so
 * Meta keeps one of each:
 *
 * - `CompleteRegistration` — `completeRegistrationEventId` from the answer of
 *   `POST /v1/me/ad-attribution`, when it is not null;
 * - `InitiateCheckout` — the attempt's `paymentId`, once the card top-up start
 *   answered `200` for a new attempt;
 * - `Purchase` — the attempt's `paymentId`, once its status is `credited`,
 *   with `value` = `amountMinor / 100` and `currency` = `USD`.
 *
 * The pixel sends no phone number, no user id and no `external_id`, not even
 * hashed: `event_id` pairs the events, and the `_fbp` cookie is shared by the
 * pixel and the server.
 */

/**
 * The version of the banner text the person answered. The same rules as the
 * consents of `AURAT-0216`: a client takes the version only from here, and the
 * web pins all 24 translations of every version in a test. Until the first
 * switch-on in production the text may be edited inside `ads-v1`; after it,
 * only with a new version. Old versions are never removed.
 */
export const AD_CONSENT_VERSIONS = ['ads-v1'] as const;
export const AdConsentVersion = z.enum(AD_CONSENT_VERSIONS);
export type AdConsentVersion = z.infer<typeof AdConsentVersion>;

/**
 * The English text the consent is given to: the body of the banner and the
 * description of the ads category in "Cookie settings". The other strings of
 * the banner (its title, the buttons) are the web's own.
 */
export const AD_CONSENT_TEXTS = {
  'ads-v1': {
    body: "We use only what the site needs to work. With your OK, we'll also use Meta's pixel to see which of our ads bring people to Aura — it sets cookies and tells Meta when you visit, sign up and pay. You can change your mind any time in Cookie settings.",
    adsCategory: {
      title: 'Ad measurement (Meta)',
      description:
        "Meta's pixel sets cookies. The pixel and our server tell Meta about your visit, sign-up and payments, with your IP address, browser and a hashed copy of your phone number, so we can see which ads work.",
    },
  },
} as const satisfies Record<
  AdConsentVersion,
  { body: string; adsCategory: { title: string; description: string } }
>;

export const AdConsentDecision = z.enum(['accepted', 'rejected']);
export type AdConsentDecision = z.infer<typeof AdConsentDecision>;

/** The person's answer to the banner. */
export const AdConsent = z.object({
  version: AdConsentVersion,
  decision: AdConsentDecision,
  /** The language the banner was shown in. */
  language: z.enum(LANGUAGES),
  /**
   * When the person pressed the button, by the browser's clock. The choice is
   * usually made before the sign-in, so the server learns of it later; it
   * keeps this beside its own time of recording.
   */
  decidedAt: z.string().datetime({ offset: true }),
});
export type AdConsent = z.infer<typeof AdConsent>;

/**
 * The Meta click cookie `_fbc`, or the same value built from `fbclid`:
 * `fb.1.<creation time, ms>.<fbclid>`. The fbclid is kept as it came, never
 * shortened — a shortened one matches nothing; a click id too long for this
 * limit is dropped by the client.
 */
export const AdFbc = z
  .string()
  .max(1024)
  .regex(/^fb\.\d\.\d{10,13}\.\S+$/);
export type AdFbc = z.infer<typeof AdFbc>;

/** The Meta browser cookie `_fbp`: `fb.1.<creation time, ms>.<random number>`. */
export const AdFbp = z
  .string()
  .max(256)
  .regex(/^fb\.\d\.\d{10,13}\.\d+$/);
export type AdFbp = z.infer<typeof AdFbp>;

const utmValue = z.string().trim().min(1).max(256);

/**
 * Where the person first came from — kept by the web at the first visit, and
 * only after "Accept". The server stores the first one it receives and never
 * replaces it.
 */
export const AdFirstTouch = z.object({
  utmSource: utmValue.optional(),
  utmMedium: utmValue.optional(),
  utmCampaign: utmValue.optional(),
  utmContent: utmValue.optional(),
  utmTerm: utmValue.optional(),
  /** Built from the `fbclid` of the landing address. */
  fbc: AdFbc.optional(),
  /** The path of the first page, without query and hash: `/`, `/match`. */
  landingPath: z
    .string()
    .max(512)
    .regex(/^\/[^?#]*$/),
  /** The first visit, by the browser's clock. */
  firstVisitAt: z.string().datetime({ offset: true }),
});
export type AdFirstTouch = z.infer<typeof AdFirstTouch>;

/**
 * The body of `POST /v1/me/ad-attribution`, and `CardTopUpRequest.adAttribution`.
 *
 * `fbc` and `fbp` are the current `_fbc` / `_fbp` cookies, for Meta to match
 * the server's events with the pixel's. With `rejected` the request carries
 * the choice alone: `firstTouch`, `fbc` and `fbp` are refused.
 */
export const AdAttribution = z
  .object({
    consent: AdConsent,
    firstTouch: AdFirstTouch.optional(),
    fbc: AdFbc.optional(),
    fbp: AdFbp.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.consent.decision !== 'rejected') {
      return;
    }
    for (const key of ['firstTouch', 'fbc', 'fbp'] as const) {
      if (value[key] !== undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} is sent only with an accepted consent`,
        });
      }
    }
  });
export type AdAttribution = z.infer<typeof AdAttribution>;

/**
 * Answer of `POST /v1/me/ad-attribution`, `200`. A body that fails the schema
 * is `400`.
 *
 * `completeRegistrationEventId` is not null once — when this call counted the
 * sign-in as a registration (a new account, and the person accepted). The
 * server sends `CompleteRegistration` with it; the web fires the pixel's
 * `CompleteRegistration` with the same `eventID`. A repeat call answers null.
 */
export const AdAttributionResponse = z.object({
  completeRegistrationEventId: z.string().uuid().nullable(),
});
export type AdAttributionResponse = z.infer<typeof AdAttributionResponse>;

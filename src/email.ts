import { z } from 'zod';

import { LANGUAGES } from './language';

/**
 * Email updates from Aura (`AURAT-0285`, BFF `AURAT-0287`): the consent to
 * marketing email, and the one-click unsubscribe.
 *
 * Marketing email is sent **only** to someone who switched it on — the switch
 * is off unless they turn it on (Privacy §10). Every switch, on or off, is a
 * record on the server with the version of the text, the language it was
 * shown in, the channel and the place (`source`); the time is the server's.
 *
 * The consent travels **inside `PATCH /v1/me`**, next to `marketingOptIn`
 * (`ProfilePatchRequest.marketingConsent`) — there is no route of its own.
 * Rules for the clients:
 *
 * - send `marketingConsent` only together with `marketingOptIn`, and only from
 *   the place it names: the press of "Email me this offer" at the end of a
 *   free trial is `trial_end`, the switch in the sign-up step `signup`, the
 *   switch in the profile `profile`. The server answers 400 `consent_invalid`
 *   to a `marketingConsent` without `marketingOptIn`;
 * - `language` is the language the text was shown in;
 * - **the text of a place changes, in any language, only together with a new
 *   version** — the same rule, and the same pinning tests, as the session
 *   boxes (`consent.ts`);
 * - a client takes the version only from here.
 *
 * Switching off needs no `marketingConsent`; when it comes, its `source` says
 * where. A client that sends `marketingOptIn` alone is recorded by the server
 * under a version of its own (the app's switch, or the web's switches before
 * `marketing-email-v1`).
 *
 * A new version is added here, released in the BFF first, and only then sent
 * by a client. Old versions are never removed.
 */
export const MARKETING_EMAIL_CONSENT_VERSIONS = ['marketing-email-v1'] as const;

/** Where the consent was given (see the rules above). */
export const MARKETING_CONSENT_SOURCES = ['signup', 'profile', 'trial_end'] as const;
export const MarketingConsentSource = z.enum(MARKETING_CONSENT_SOURCES);
export type MarketingConsentSource = z.infer<typeof MarketingConsentSource>;

/**
 * The English text of each place of a version — what the person agreed to,
 * in their own language. The translations live in the clients, pinned by
 * their tests. `trial_end` is the button and the line under it, as one text.
 */
export const MARKETING_EMAIL_CONSENT_TEXTS = {
  'marketing-email-v1': {
    trial_end:
      'Email me this offer. Up to 3 reminders over 3 days, then occasional offers from Aura. Unsubscribe any time.',
    signup:
      "Yes, I'd like email updates about special offers, exclusive promotions and personalised recommendations from Aura.",
    profile:
      'Email updates about offers. Special offers, exclusive promotions and personalised recommendations from Aura, by email.',
  },
} as const satisfies Record<
  (typeof MARKETING_EMAIL_CONSENT_VERSIONS)[number],
  Record<MarketingConsentSource, string>
>;

export const MarketingConsentVersion = z.enum(MARKETING_EMAIL_CONSENT_VERSIONS);
export type MarketingConsentVersion = z.infer<typeof MarketingConsentVersion>;

/** Email updates were switched on (or off) from this place, with this text. */
export const MarketingConsent = z.object({
  version: MarketingConsentVersion,
  language: z.enum(LANGUAGES),
  source: MarketingConsentSource,
});
export type MarketingConsent = z.infer<typeof MarketingConsent>;

/**
 * `POST /v1/email/unsubscribe` — the web's page `/email/unsubscribe#t=…`
 * sends the token from the link's fragment. Public: no sign-in, no fee
 * (CAN-SPAM, GDPR art. 7(3)). Always 200, whatever the token — the answer
 * says nothing about whether it named anyone.
 *
 * The same route takes a mail client's one-click unsubscribe (RFC 8058): the
 * token in `?t=` and a form body `List-Unsubscribe=One-Click`. That one is the
 * server's business only; a client never builds it.
 */
export const EMAIL_UNSUBSCRIBE_TOKEN_MAX_LENGTH = 512;
export const EmailUnsubscribeRequest = z
  .object({ token: z.string().min(1).max(EMAIL_UNSUBSCRIBE_TOKEN_MAX_LENGTH) })
  .strict();
export type EmailUnsubscribeRequest = z.infer<typeof EmailUnsubscribeRequest>;

/** The page that carries the unsubscribe token in its fragment (`#t=`). */
export const EMAIL_UNSUBSCRIBE_PATH = '/email/unsubscribe';

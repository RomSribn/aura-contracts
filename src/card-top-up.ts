import { z } from 'zod';

import { AdAttribution } from './ad-attribution';
import { TermsConsent } from './consent';
import {
  checkPayLeaveText,
  PAY_LEAVE_TEXT_MAX_LENGTH,
  PayLeaveContext,
  payLeaveText,
} from './pay-leave';

/**
 * Card top-up on the web (`AURAD-0023`; BFF `AURAT-0207`, web `AURAT-0208`): a
 * third way into the prepaid USD wallet beside Google Play and the App Store.
 * The person pays on the payment provider's hosted page (`hosted`), in the
 * provider's form mounted inside our own page (`embedded`, v0.33.0, BFF
 * `AURAT-0211`), or in our own sheet built from the provider's elements
 * (`elements`, v0.34.0, BFF `AURAT-0213`, web `AURAT-0212`). Either way the BFF
 * credits the wallet only on the provider's own word (its webhook, or the BFF
 * asking it), never because the browser returned to `returnPath` or the form
 * said "done".
 *
 * The provider is not named on the wire, the way the app never learns that
 * Chatwoot exists: these shapes say "card", the BFF knows it is Stripe.
 */

/**
 * The amount rule, one for the web and the BFF (owner, `AURAT-0207` decision
 * 1): whole dollars from `CARD_TOP_UP_MIN_USD` to `CARD_TOP_UP_MAX_USD`. The
 * provider charges a fixed part on every payment, so a $1 top-up would lose
 * about a third to fees; a shortfall under the minimum is topped up by the
 * minimum and the rest stays on the balance. The ceiling is the store ladder's.
 */
export const CARD_TOP_UP_MIN_USD = 5;
export const CARD_TOP_UP_MAX_USD = 120;

/**
 * How the payment page is shown (v0.33.0 and v0.34.0, `AURAD-0023` amendments
 * 2026-11-11 and 2026-11-12):
 *
 * - `hosted` — the person is sent to the provider's own page and comes back
 *   to `returnPath` (or to it with `cancelled=1`);
 * - `embedded` — the provider's form is mounted inside our page with the
 *   `clientSecret` and `publicKey` of the answer. Cards and wallets finish in
 *   place; a bank method (iDEAL, Bancontact) leaves for the bank and comes
 *   back to `returnPath`. There is no "back" link: when the person closes the
 *   form, the client calls `POST …/:paymentId/cancel`;
 * - `elements` (v0.34.0) — the same attempt, but the client draws the sheet
 *   itself from the provider's elements, initialised with the answer's
 *   `clientSecret` and `publicKey`: the wallet buttons, the card step, and —
 *   **required**, because the price is converted to the buyer's currency —
 *   the currency selector (the client must allow that conversion when it
 *   initialises). When the attempt asks for consent to our Terms, the client
 *   shows the provider's terms element; when the account has no email, the
 *   client collects one, since a card payment cannot finish without it. The
 *   client confirms so that only a redirect-based method (a bank) leaves the
 *   page, for `returnPath`. Closing the sheet — or moving to another amount,
 *   which is a new attempt with a new `paymentId` — is `POST
 *   …/:paymentId/cancel` for the old one.
 */
export const CardCheckoutUi = z.enum(['hosted', 'embedded', 'elements']);
export type CardCheckoutUi = z.infer<typeof CardCheckoutUi>;

/**
 * Body of `POST /v1/wallet/top-ups/card`. Answers `CardTopUpResponse`, `200`.
 *
 * `paymentId` is the client's id for this attempt and the idempotency key: a
 * repeat with the same id, amount and `ui` answers the same page (or the same
 * form) while it is still open. A new attempt needs a new id.
 *
 * `amountMinor` is credited exactly — it must be a whole number of dollars
 * inside the rule above, or the answer is 400 `card_top_up_amount_invalid`.
 * The server checks it; nothing here is trusted to be a price.
 *
 * `returnPath` is a path on the site that made the request (its `Origin`
 * must be one of the BFF's web origins), e.g. `/checkout?payment=<id>`. The
 * provider sends the person back to it after paying, and — `hosted` only —
 * to the same path with `cancelled=1` added when they step back. Anything
 * that is not a plain path — a scheme, `//host`, a backslash — is 400
 * `card_top_up_return_path_invalid`.
 *
 * `ui` picks how the page is shown; left out, it is `hosted` (the v0.32.0
 * behaviour).
 */
export const CardTopUpRequest = z.object({
  paymentId: z.string().uuid(),
  amountMinor: z.number().int().positive(),
  returnPath: z.string().min(1).max(512).startsWith('/'),
  ui: CardCheckoutUi.default('hosted'),
  /**
   * The web's own Terms box was ticked (`v0.35.0`, `AURAT-0216`,
   * `AURAT-0218`): `terms-v1`. Sent with **every new attempt** — a new
   * `paymentId`, a change of amount included; the box itself stays ticked
   * across those, and the client opens the provider's session only after it
   * was first ticked. When the server collects the Terms consent itself
   * (instead of the provider's box), a new attempt without it is 400
   * `consent_required` — no attempt is created, the provider is not called.
   * A repeat of the same `paymentId` is answered as before, without it.
   */
  termsConsent: TermsConsent.optional(),
  /**
   * The Terms were accepted in the sheet of this free trial (`v0.45.0`,
   * `AURAT-0273`, `BookSessionRequest.termsConsent`) — sent **instead of**
   * `termsConsent` with an attempt that pays for an extension of that trial.
   * Taken while that trial — the person's own, carrying that consent — runs
   * with its countdown started, or — over — while its window to extend is
   * still open (`SessionTrial.extendableUntil`, `v0.47.0`). Before the
   * advisor's first reply it is 409 `TRIAL_NOT_STARTED`: no extension is sold
   * yet, so no money comes in for one. Any other session (over with no window
   * open, not a trial, someone else's, no consent) does not
   * count: the attempt is judged as if the field had not come (400
   * `consent_required` while the server collects the Terms consent itself).
   * `termsConsent`, when sent too, wins.
   */
  termsConsentSessionId: z.string().min(1).max(64).optional(),
  /**
   * The cookie-banner choice and where the person came from (`v0.36.0`,
   * `AURAT-0227`, `AURAT-0228`) — sent with every new attempt once a choice
   * has been made. Counted for a new attempt only. **Never a `400` because of
   * this field**: the server drops a value it cannot read, and the payment
   * goes on.
   */
  adAttribution: AdAttribution.optional(),
  /**
   * What the person is paying for (`v0.56.0`, `AURAT-0321`, `AURAT-0315`) —
   * sent with every new attempt. Kept with the attempt, so that the server can
   * ask later about one left unpaid (`PayQuestion`); without it, only a payment
   * for carrying on after a free trial is known. The client's word: no money
   * depends on it. **Never a `400` because of this field**: a value the server
   * does not know is dropped, and the payment goes on.
   */
  context: PayLeaveContext.optional(),
});
export type CardTopUpRequest = z.infer<typeof CardTopUpRequest>;

/**
 * What to do next — by `kind`:
 *
 * - `redirect` — navigate to `redirectUrl`, never embed it. With `ui:
 *   'hosted'` it is the provider's page. In **any** mode it can also be our
 *   own `returnPath`: the person has already paid and the payment is waiting
 *   to be confirmed — show its status, do not start a new attempt;
 * - `embedded` (`ui: 'embedded'` or `ui: 'elements'`) — mount the provider's
 *   form (`embedded`) or build the sheet from its elements (`elements`) with
 *   `clientSecret`, initialised with `publicKey`. A repeat of the same
 *   `paymentId` while the attempt is open answers the same `clientSecret`.
 *   `clientSecret` lets anyone holding it pay this attempt: keep it in memory,
 *   never in a URL, storage or a log.
 */
export const CardTopUpResponse = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('redirect'),
    redirectUrl: z.string().url(),
  }),
  z.object({
    kind: z.literal('embedded'),
    clientSecret: z.string().min(1),
    /** The provider's public (publishable) key — not a secret. */
    publicKey: z.string().min(1),
  }),
]);
export type CardTopUpResponse = z.infer<typeof CardTopUpResponse>;

/**
 * Where a card top-up stands — the same four values as the web's
 * `TopUpStatus`:
 *
 * - `pending` — not settled yet (still on the provider's page, or a bank
 *   method that confirms later); ask again;
 * - `credited` — the money is on the balance;
 * - `declined` — the provider refused the payment; nothing was charged;
 * - `cancelled` — the person stepped back, or the page expired unpaid.
 */
export const CardTopUpStatus = z.enum(['pending', 'credited', 'declined', 'cancelled']);
export type CardTopUpStatus = z.infer<typeof CardTopUpStatus>;

/**
 * Answer of `GET /v1/wallet/top-ups/card/:paymentId` and of
 * `POST /v1/wallet/top-ups/card/:paymentId/cancel`. Another account's id, or
 * one the server never saw, is `404`.
 *
 * `cancel` closes a page that is still open and answers `cancelled` — unless
 * the person managed to pay in the meantime, in which case it answers what
 * the payment is (`credited` or `pending`). It is safe to call on any status.
 * Its optional body, `CardTopUpCancelRequest` (`v0.50.0`), says why.
 */
export const CardTopUpStatusResponse = z.object({
  paymentId: z.string().uuid(),
  status: CardTopUpStatus,
  /** What this top-up credits (or credited) to the wallet, in USD cents. */
  amountMinor: z.number().int().positive(),
  /** The wallet balance now, so the client can refresh it without asking. */
  balanceMinor: z.number().int(),
});
export type CardTopUpStatusResponse = z.infer<typeof CardTopUpStatusResponse>;

/**
 * Why the client closed an attempt it did not pay (`v0.50.0`, BFF `AURAT-0295`,
 * web `AURAT-0291`) — sent with `POST …/:paymentId/cancel`, so the server can
 * tell a person who left from a sheet the client itself let go:
 *
 * - `closed` — the person closed the sheet or the bar, or left the page;
 * - `amount` — the amount changed: the old attempt is closed behind the new
 *   one;
 * - `window` — the window to extend a free trial ran out and the bar went by
 *   itself;
 * - `ttl` — the client's own timer for an open payment page ran out unpaid;
 * - `handoff` — the attempt was closed while moving between the bar and the
 *   sheet (the same purchase carried on in a new attempt);
 * - `load_failed` — the provider's script or elements could not be loaded or
 *   mounted, so nothing could be paid;
 * - `stale` — the start was answered after the attempt was no longer wanted,
 *   and it was closed at once;
 * - `returned` — the person came back from the provider's hosted page without
 *   paying (`ui: 'hosted'`, the `cancelled=1` return).
 */
export const CardTopUpCancelReason = z.enum([
  'closed',
  'amount',
  'window',
  'ttl',
  'handoff',
  'load_failed',
  'stale',
  'returned',
]);
export type CardTopUpCancelReason = z.infer<typeof CardTopUpCancelReason>;

/**
 * Body of `POST /v1/wallet/top-ups/card/:paymentId/cancel` (`v0.50.0`) —
 * optional: no body is the call as before, with no reason. The reason is kept
 * only when this call is the one that closes the attempt; a repeated cancel,
 * or one after the person managed to pay, keeps nothing.
 *
 * Closing matters more than the reason: the server **never answers `400`
 * because of `reason`** — a value it does not know (a client newer than the
 * server) is taken as no reason, and the attempt is closed all the same.
 */
export const CardTopUpCancelRequest = z.object({
  reason: CardTopUpCancelReason.optional(),
});
export type CardTopUpCancelRequest = z.infer<typeof CardTopUpCancelRequest>;

/**
 * What the person answered when asked why they left the payment (`v0.53.0`, BFF
 * `AURAT-0312`, web `AURAT-0311`) — optional, one tap, or their own words:
 *
 * - `too_expensive` — it costs too much;
 * - `not_now` — not at this moment;
 * - `expected_free` — they expected it to be free;
 * - `trial_not_for_me` — the free trial did not suit them (offered only to a
 *   person whose trial ran);
 * - `card_trust` — they would rather not enter a card here;
 * - `payment_problem` — the payment did not work;
 * - `other` (`v0.54.0`) — something else, in the person's own words: comes with
 *   `CardTopUpLeaveRequest.text`.
 */
export const CardTopUpLeaveAnswer = z.enum([
  'too_expensive',
  'not_now',
  'expected_free',
  'trial_not_for_me',
  'card_trust',
  'payment_problem',
  'other',
]);
export type CardTopUpLeaveAnswer = z.infer<typeof CardTopUpLeaveAnswer>;

/**
 * What the person was paying for when they left (`v0.53.0`). The same values as
 * `PayLeaveContext`, which a store payment uses too (`v0.55.0`).
 */
export const CardTopUpLeaveContext = PayLeaveContext;
export type CardTopUpLeaveContext = z.infer<typeof CardTopUpLeaveContext>;

/**
 * The longest `CardTopUpLeaveRequest.text` (`v0.54.0`) — the same rule as
 * `PAY_LEAVE_TEXT_MAX_LENGTH`.
 */
export const CARD_TOP_UP_LEAVE_TEXT_MAX_LENGTH = PAY_LEAVE_TEXT_MAX_LENGTH;

/**
 * When the person was asked (`v0.56.0`, BFF `AURAT-0321`, web `AURAT-0315`):
 *
 * - `close` — at once, as they left the payment;
 * - `return` — on a later visit, because the server said so (`PayQuestion`,
 *   kind `payment`).
 */
export const CardTopUpLeaveAskedOn = z.enum(['close', 'return']);
export type CardTopUpLeaveAskedOn = z.infer<typeof CardTopUpLeaveAskedOn>;

/**
 * Body of `POST /v1/wallet/top-ups/card/:paymentId/leave-answer` (`v0.53.0`).
 * Answers `204` with no body.
 *
 * Two calls: `answer: null` when the question is shown, then the answer, if the
 * person gives one. `answer` is required, so a body that forgot it is never
 * taken for "shown".
 *
 * The first call fixes the time (the server's clock) and the `context`. An
 * answer lands on top of a `null`, or on its own if it arrives first; nothing
 * else is ever overwritten. A repeat is `204` and changes nothing, and so is a
 * call about an attempt that was paid.
 *
 * Unlike the cancel's `reason`, the body is strict: a value the server does not
 * know is `400`. Another account's `paymentId`, or one the server never saw,
 * is `404`. The attempt's status and the money never change.
 *
 * `text` (`v0.54.0`) goes with `answer: 'other'` and with nothing else: `other`
 * without it, or `text` beside another answer or `null`, is `400`. It is
 * written together with the answer, once, under the same rule.
 */
export const CardTopUpLeaveRequest = z
  .object({
    /** `null` — the question was shown, with no answer (yet). */
    answer: CardTopUpLeaveAnswer.nullable(),
    context: CardTopUpLeaveContext,
    /**
     * The person's own reason, trimmed, 1 to `CARD_TOP_UP_LEAVE_TEXT_MAX_LENGTH`
     * characters. Whatever they typed: show it escaped, never log it. A NUL
     * character is refused — the server's database cannot store one.
     */
    text: payLeaveText.optional(),
    /**
     * When the question was shown (`v0.56.0`, `AURAT-0321`). Left out — not
     * said: a client older than the field, which asks on closing only. Fixed by
     * the first call, like `context`.
     */
    askedOn: CardTopUpLeaveAskedOn.optional(),
  })
  .superRefine(checkPayLeaveText);
export type CardTopUpLeaveRequest = z.infer<typeof CardTopUpLeaveRequest>;

/** 400: the amount is not whole dollars inside `CARD_TOP_UP_MIN_USD…MAX_USD`. */
export const CARD_TOP_UP_AMOUNT_INVALID = 'card_top_up_amount_invalid';
/** 400: `returnPath` is not a plain path, or the request came from no web origin. */
export const CARD_TOP_UP_RETURN_PATH_INVALID = 'card_top_up_return_path_invalid';
/**
 * 409: this `paymentId` is already used — by another account, with another
 * amount, with another `ui`, or for an attempt that has finished (paid,
 * declined, cancelled or expired). Start again with a new id.
 */
export const CARD_TOP_UP_PAYMENT_CONFLICT = 'card_top_up_payment_conflict';
/**
 * 429: this account started too many new attempts in a short while (a new
 * `paymentId` each). The `Retry-After` header says in how many seconds a new
 * one is accepted. A repeat of an attempt already started — the same
 * `paymentId` — is never refused for this.
 */
export const CARD_TOP_UP_TOO_MANY_STARTS = 'card_top_up_too_many_starts';

import { z } from 'zod';

import { checkPayLeaveText, PayLeaveContext, payLeaveText } from './pay-leave';

/**
 * Why a person left a store payment in the mobile app (`v0.55.0`, BFF
 * `AURAT-0314`, app `AURAT-0313`) — the question the web asks after a card
 * payment (`CardTopUpLeaveRequest`), where the payment would have gone through
 * Google Play or the App Store. The server has no attempt to attach it to, so
 * the question carries an id of its own.
 */

/**
 * What the person answered — optional, one tap, or their own words:
 *
 * - `too_expensive` — it costs too much;
 * - `not_now` — not at this moment;
 * - `expected_free` — they expected it to be free;
 * - `trial_not_for_me` — the free trial did not suit them (offered only to a
 *   person whose trial ran);
 * - `store_payment` — paying through Google Play or the App Store does not suit
 *   them (in place of the card's `card_trust`);
 * - `payment_problem` — the payment did not work;
 * - `other` — something else, in the person's own words: comes with
 *   `StoreLeaveRequest.text`.
 */
export const StoreLeaveAnswer = z.enum([
  'too_expensive',
  'not_now',
  'expected_free',
  'trial_not_for_me',
  'store_payment',
  'payment_problem',
  'other',
]);
export type StoreLeaveAnswer = z.infer<typeof StoreLeaveAnswer>;

/**
 * Body of `POST /v1/wallet/top-ups/store/leave-answer`. Answers `204` with no
 * body.
 *
 * Two calls with the same `leaveId`: `answer: null` when the question is shown,
 * then the answer, if the person gives one. `answer` is required, so a body
 * that forgot it is never taken for "shown". Send the same `context`,
 * `productId` and `storeOpened` in both: whichever call arrives first fixes
 * them, the platform (`X-Aura-Platform`) and the time (the server's clock).
 *
 * An answer lands on top of a `null`, or on its own if it arrives first;
 * nothing else is ever overwritten. A repeat is `204` and changes nothing. The
 * server keeps a limited number of questions per account a day: one over it is
 * `204` too, and nothing is kept.
 *
 * The body is strict: a value the server does not know, a `productId` it does
 * not sell among them, is `400`. A `leaveId` another account has used, or
 * billing switched off, is `404`. No money moves.
 */
export const StoreLeaveRequest = z
  .object({
    /** The client's id for this showing of the question: a new one each time it is shown. */
    leaveId: z.string().uuid(),
    /** `null` — the question was shown, with no answer (yet). */
    answer: StoreLeaveAnswer.nullable(),
    context: PayLeaveContext,
    /**
     * The store product that was chosen, e.g. `aura.topup.usd25` — the same ids
     * as in `GooglePlayTopUpRequest` and `AppleTopUpRequest`. The amount is the
     * server's own for it; there is no amount here on purpose.
     */
    productId: z.string().min(1),
    /** The store's payment sheet was opened at least once before the person left. */
    storeOpened: z.boolean(),
    /**
     * The person's own reason, trimmed, 1 to `PAY_LEAVE_TEXT_MAX_LENGTH`
     * characters, with `answer: 'other'` and with nothing else: `other` without
     * it, or `text` beside another answer or `null`, is `400`. Whatever they
     * typed: show it escaped, never log it. A NUL character is refused.
     */
    text: payLeaveText.optional(),
  })
  .superRefine(checkPayLeaveText);
export type StoreLeaveRequest = z.infer<typeof StoreLeaveRequest>;

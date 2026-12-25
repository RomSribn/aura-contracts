import { z } from 'zod';

import { checkPayLeaveText, payLeaveText } from './pay-leave';

/**
 * What stopped a person after a free trial they never tried to pay beyond
 * (`v0.56.0`, BFF `AURAT-0321`, web `AURAT-0315`) — the question the web asks
 * after a card payment left unpaid, where no payment was even begun. Asked only
 * when the server says so (`PayQuestion`, kind `trial`).
 */

/**
 * What the person answered — optional, one tap, or their own words:
 *
 * - `too_expensive` — it costs too much;
 * - `not_now` — not at this moment;
 * - `expected_free` — they expected it to be free;
 * - `trial_not_for_me` — the free trial did not suit them;
 * - `card_trust` — they would rather not enter a card here;
 * - `trial_enough` — the free minutes were enough;
 * - `did_not_see` — they did not see how to continue;
 * - `other` — something else, in the person's own words: comes with
 *   `TrialLeaveRequest.text`.
 *
 * No `payment_problem`: there was no payment.
 */
export const TrialLeaveAnswer = z.enum([
  'too_expensive',
  'not_now',
  'expected_free',
  'trial_not_for_me',
  'card_trust',
  'trial_enough',
  'did_not_see',
  'other',
]);
export type TrialLeaveAnswer = z.infer<typeof TrialLeaveAnswer>;

/**
 * Body of `POST /v1/sessions/:sessionId/leave-answer`, where `sessionId` is the
 * trial's. Answers `204` with no body.
 *
 * Two calls: `answer: null` when the question is shown, then the answer, if the
 * person gives one. `answer` is required, so a body that forgot it is never
 * taken for "shown". The first call fixes the time (the server's clock). An
 * answer lands on top of a `null`, or on its own if it arrives first; nothing
 * else is ever overwritten. A repeat is `204` and changes nothing, and so is a
 * first call about a trial that was extended meanwhile.
 *
 * The body is strict: a value the server does not know is `400`. Another
 * person's session, one that is not a free trial, or a trial whose minutes
 * never ran is `404`. No money moves.
 */
export const TrialLeaveRequest = z
  .object({
    /** `null` — the question was shown, with no answer (yet). */
    answer: TrialLeaveAnswer.nullable(),
    /**
     * The person's own reason, trimmed, 1 to `PAY_LEAVE_TEXT_MAX_LENGTH`
     * characters, with `answer: 'other'` and with nothing else: `other` without
     * it, or `text` beside another answer or `null`, is `400`. Whatever they
     * typed: show it escaped, never log it. A NUL character is refused.
     */
    text: payLeaveText.optional(),
  })
  .superRefine(checkPayLeaveText);
export type TrialLeaveRequest = z.infer<typeof TrialLeaveRequest>;

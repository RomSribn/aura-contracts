import { z } from 'zod';

import { PayLeaveContext } from './pay-leave';

/**
 * What the web may ask this person now — "What stopped you?" — by `kind`
 * (`v0.56.0`, BFF `AURAT-0321`, web `AURAT-0315`):
 *
 * - `trial` — their free trial ran and ended, and they never tried to pay.
 *   Answered with `TrialLeaveRequest` on `sessionId`;
 * - `payment` — a card payment left unpaid with no word from the client: the
 *   tab was closed with the form open. `context` is what it paid for. Answered
 *   with `CardTopUpLeaveRequest` on `paymentId`, the same `context` and
 *   `askedOn: 'return'`.
 */
export const PayQuestion = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('trial'), sessionId: z.string() }),
  z.object({
    kind: z.literal('payment'),
    paymentId: z.string().uuid(),
    context: PayLeaveContext,
  }),
]);
export type PayQuestion = z.infer<typeof PayQuestion>;

/**
 * Answer of `GET /v1/wallet/pay-question`. `null` — nothing to ask. At most one
 * question a week per person, whichever it was and wherever it was asked, and
 * none while a session is booked or running: the server keeps to that, the
 * client decides only when the screen is free.
 *
 * A read: it records nothing. Ask right before showing — the answer goes stale
 * — and report the showing with `answer: null` on the question's own route.
 * `404` — an older server, or card payments switched off: ask nothing.
 */
export const PayQuestionResponse = z.object({ question: PayQuestion.nullable() });
export type PayQuestionResponse = z.infer<typeof PayQuestionResponse>;

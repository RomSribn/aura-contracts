import { z } from 'zod';

// What the questions "What stopped you?" share — after a card payment
// (`card-top-up.ts`), after a store one (`store-leave.ts`) and after a free
// trial (`trial-leave.ts`).

/**
 * What the person was paying for when they left (`v0.53.0` as
 * `CardTopUpLeaveContext`, under this name since `v0.55.0`):
 *
 * - `trial_extension` — carrying on after a free trial;
 * - `extension` — more time in a paid session;
 * - `booking` — a new session;
 * - `top_up` — the balance itself.
 *
 * The client's word, for reports only: the server does not check it, and no
 * money depends on it.
 */
export const PayLeaveContext = z.enum(['trial_extension', 'extension', 'booking', 'top_up']);
export type PayLeaveContext = z.infer<typeof PayLeaveContext>;

/**
 * The longest reason in the person's own words: after trimming, in UTF-16 units
 * — JS `.length`, the way a text field's `maxLength` counts.
 */
export const PAY_LEAVE_TEXT_MAX_LENGTH = 300;

/**
 * The person's own reason, trimmed, 1 to `PAY_LEAVE_TEXT_MAX_LENGTH`
 * characters. A NUL character is refused — the server's database cannot store
 * one. Not exported from the package: it is a field of the requests.
 */
export const payLeaveText = z
  .string()
  .trim()
  .min(1)
  .max(PAY_LEAVE_TEXT_MAX_LENGTH)
  .refine((value) => !value.includes('\u0000'), 'text must not contain a NUL character');

/** `text` goes with `answer: 'other'` and with nothing else. Not exported from the package. */
export function checkPayLeaveText(
  value: { answer: string | null; text?: string | undefined },
  ctx: z.RefinementCtx,
): void {
  if (value.answer === 'other' && value.text === undefined) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['text'],
      message: "text is required with answer 'other'",
    });
  }
  if (value.answer !== 'other' && value.text !== undefined) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['text'],
      message: "text is only allowed with answer 'other'",
    });
  }
}

import { z } from 'zod';

import { LANGUAGES } from './language';

/**
 * Aura's AI assistant (`AURAF-0026` stage 2; BFF `AURAT-0300`, web `AURAT-0301`,
 * app `AURAT-0302`): when no advisor is online, a person may let an AI answer
 * until an advisor is back. It is an AI, not an advisor or a person — every
 * message of it carries `Message.assistant` and is signed with
 * `ASSISTANT_DISPLAY_NAME` — and it gives no readings.
 *
 * It answers only after an explicit consent of its own (GDPR art. 9(2)(a)),
 * separate from the chat consent (`ChatSettings.consent`). The consent travels
 * **inside `PATCH /v1/me/chat-settings`**, next to the switch
 * (`ChatSettingsPatchRequest.assistantEnabled` / `assistantConsent`) — there is
 * no route of its own. Every switch, on or off, is a record on the server with
 * the version of the text, the language it was shown in, the channel and the
 * place (`source`); the time is the server's.
 *
 * Rules for the clients — the same as for email updates (`email.ts`):
 *
 * - send `assistantConsent` only together with `assistantEnabled`, and only
 *   from the place it names: the button of the "advisor is away" card
 *   (`AdvisorAway`) is
 *   `away_card`, the switch in the profile `profile`. Switching on needs it —
 *   400 `consent_required` without; a consent without the switch is 400
 *   `consent_invalid`. Switching off is always accepted; when a consent comes
 *   with it, its `source` says where;
 * - `language` is the language the text was shown in;
 * - **the text of a place changes, in any language, only together with a new
 *   version.** The web and the app each pin all 24 translations of every
 *   version in a test, so editing a translation without a new version fails CI;
 * - a client takes the version only from here.
 *
 * A new version is added here, released in the BFF first, and only then sent
 * by a client: the server refuses a version it does not know. Old versions are
 * never removed.
 */
export const ASSISTANT_CONSENT_VERSIONS = ['assistant-v1'] as const;

/** Where the consent was given (see the rules above). */
export const ASSISTANT_CONSENT_SOURCES = ['away_card', 'profile'] as const;
export const AssistantConsentSource = z.enum(ASSISTANT_CONSENT_SOURCES);
export type AssistantConsentSource = z.infer<typeof AssistantConsentSource>;

/**
 * The English text of each place of a version — what the person agreed to, in
 * their own language. The translations live in the clients, pinned by their
 * tests.
 *
 * - `away_card` — the button and the line under it, as one text: the button
 *   reads "Ask Aura's AI assistant", the line is the rest (`AURAT-0299-002` C).
 * - `profile` — the switch's title and the line under it, as one text: the
 *   title reads "Aura's AI assistant when advisors are away", the line is the
 *   rest.
 */
export const ASSISTANT_CONSENT_TEXTS = {
  'assistant-v1': {
    away_card:
      "Ask Aura's AI assistant. By tapping, you agree that Aura's AI assistant — an AI, not an advisor — reads what you write here, including any sensitive details you share, and answers until an advisor is back. It gives no readings. Turn it off any time in your profile.",
    profile:
      "Aura's AI assistant when advisors are away. By switching it on, you agree that Aura's AI assistant — an AI, not an advisor — reads what you write to it, including any sensitive details you share, and answers until an advisor is back. It gives no readings. Turn it off any time.",
  },
} as const satisfies Record<
  (typeof ASSISTANT_CONSENT_VERSIONS)[number],
  Record<AssistantConsentSource, string>
>;

export const AssistantConsentVersion = z.enum(ASSISTANT_CONSENT_VERSIONS);
export type AssistantConsentVersion = z.infer<typeof AssistantConsentVersion>;

/** The assistant was switched on (or off) from this place, with this text. */
export const AssistantConsent = z.object({
  version: AssistantConsentVersion,
  language: z.enum(LANGUAGES),
  source: AssistantConsentSource,
});
export type AssistantConsent = z.infer<typeof AssistantConsent>;

/**
 * The name the assistant is shown under — its bubble, the previews, the title
 * of its push. English; the clients translate it with their other strings.
 */
export const ASSISTANT_DISPLAY_NAME = "Aura's AI assistant";

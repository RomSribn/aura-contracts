import { z } from 'zod';
import { AdvisorId } from './advisor';
import { ExtensionConsent, SessionConsent, TermsConsent } from './consent';
import { TarotCardId } from './tarot';

/**
 * Paid session (AURAD-0009): a **scheduled** block of prepaid minutes, consumed
 * inside the one durable advisor thread (AURAD-0003). Money is always integer
 * USD minor units (cents).
 *
 * The rail is the prepaid wallet, not a card — the design pays the slot by card
 * but that needs a PSP which does not exist, so `AURAD-0009` keeps the wallet
 * and every screen of the flow can complete. Refunds exist **only before the
 * session starts** (≥24h full, <24h half); once it is running, `AURAD-0002`'s
 * rule still holds and the remaining minutes are forfeited.
 *
 * The client never sends a price, a cost or a discount: it sends *when* and
 * *how long*, and the server resolves the advisor's price, applies any credit,
 * computes the charge and moves the money inside a locked transaction
 * (`AURAT-0008` D1).
 */
/**
 * Формат идентификатора сессии. Строгий по той же причине, что и `AdvisorId`:
 * значение приходит из приложения в путь запроса, и сервер обязан отвергнуть
 * непохожее до похода в базу. Перенесено из BFF при объединении контрактов
 * (AURAT-0034) — здесь такой схемы не было вовсе, а `Session.id` был просто
 * `z.string()`, так что подключение пакета «как есть» сняло бы проверку с
 * четырёх эндпойнтов.
 */
export const SessionId = z
  .string()
  .regex(/^[a-z0-9]{1,64}$/, 'sessionId must be 1-64 chars of [a-z0-9]');
export type SessionId = z.infer<typeof SessionId>;

export const SessionStatus = z.enum([
  /** Booked and paid for, waiting for its slot. */
  'SCHEDULED',
  /** Its slot arrived; the meter is running. */
  'ACTIVE',
  'FINISHED',
  /** Cancelled before it started; see `refundedMinor` on the cancel response. */
  'CANCELLED',
]);
export type SessionStatus = z.infer<typeof SessionStatus>;

/** How a session ended: the meter ran the block down, or the user ended early. */
export const SessionFinishReason = z.enum(['EXHAUSTED', 'ENDED_EARLY']);
export type SessionFinishReason = z.infer<typeof SessionFinishReason>;

/**
 * How a free trial ended (`SessionTrial.outcome`, `v0.45.0`):
 *
 * - `used` — the countdown ran out, or the person ended it: the trial is spent;
 * - `unanswered` — the person wrote and the advisor did not answer in time:
 *   the session is closed and **the trial is available again**;
 * - `no_show` — the person never wrote: the session is closed, the trial is
 *   spent;
 * - `away` (`v0.51.0`, BFF `AURAT-0303`) — the advisor answered while the
 *   person was away (`SessionTrial.waitingFor` `you`), and the person did not
 *   come back within the hours the server sets: the session is closed and **the
 *   trial is available again** — once: a second such trial closes as
 *   `no_show`. No apology, the advisor did answer. Whether the person can book
 *   the trial again is the wallet's `trial`, as after `unanswered`.
 *
 * A plain string on the wire (`SessionTrial.outcome`), so that an outcome added
 * later cannot break parsing in a released client.
 */
export const SESSION_TRIAL_OUTCOMES = ['used', 'unanswered', 'no_show', 'away'] as const;
export type SessionTrialOutcome = (typeof SESSION_TRIAL_OUTCOMES)[number];

/**
 * Whom a free trial waits for before its countdown (`SessionTrial.waitingFor`,
 * `v0.51.0`, BFF `AURAT-0303`):
 *
 * - `advisor` — the advisor's first reply, as before `v0.51.0`;
 * - `you` — the person: the advisor answered while they were away, and the
 *   free minutes start with their reply.
 *
 * A plain string on the wire, like `SessionTrial.outcome`: a value added later
 * cannot break parsing in a released client — treat one you do not know as
 * `advisor`.
 */
export const TRIAL_WAITING_FOR = ['advisor', 'you'] as const;
export type TrialWaitingFor = (typeof TRIAL_WAITING_FOR)[number];

/**
 * A free-trial session (`v0.45.0`, `AURAT-0273`): the first minutes are free
 * and **they count from the advisor's first reply**, not from the start —
 * and, since `v0.51.0` (BFF `AURAT-0303`), only while **both are in the
 * chat**: a reply into a chat the person left long ago starts nothing.
 *
 * - `minutes` — the free minutes of the booking (`bookedMinutes` adds every
 *   extension on top).
 * - `clockStartedAt` — ISO 8601, when the advisor's first reply started the
 *   countdown; `null` while the session waits for it. While it waits,
 *   `Session.endsAt` is **the waiting limit**, not the end of the minutes: the
 *   session closes there (`outcome` `unanswered` or `no_show`) unless the
 *   advisor answers. Show "waiting for the first reply", not a countdown, and
 *   count down from `endsAt` only once `clockStartedAt` is set — `endsAt` then
 *   moves to the end of the minutes.
 * - `waitingFor` (`v0.51.0`, BFF `AURAT-0303`) — whom the trial waits for
 *   while `clockStartedAt` is `null` and the session is `ACTIVE`, one of
 *   `TRIAL_WAITING_FOR` (a plain string); `null` once the countdown runs or the
 *   session is not running; absent — a server older than `v0.51.0`: read it as
 *   `advisor`.
 *   - `advisor` — show "‹advisor› is joining — your N free minutes start with
 *     the first reply", as before.
 *   - `you` — the advisor has answered, the person was away: show "Your N free
 *     minutes start when you reply", no countdown and no extension (409
 *     `TRIAL_NOT_STARTED`, as in any wait). `Session.endsAt` is then how long
 *     the trial waits for the person (hours); it closes there with outcome
 *     `away` unless they write. Their message starts the countdown at once
 *     when the advisor is still in the chat; otherwise the trial waits for the
 *     advisor again (`advisor`, the usual answer wait), and the next reply
 *     starts it. The server also sends a push with its own title and text
 *     (`AnnouncementPushData` with `advisorId`) when this begins.
 * - `outcome` — how it ended, one of `SESSION_TRIAL_OUTCOMES` (a plain
 *   string); `null` until it has — and `null` again while a trial extended in
 *   its window (below) runs; it is `used` again when that block ends.
 * - `extendableUntil` (`v0.47.0`, BFF `AURAT-0286`) — ISO 8601, the end of the
 *   **window to extend a trial that is over**: a trial whose time ran out
 *   (`EXHAUSTED`, outcome `used`) and that was never extended can still be
 *   extended until then — its `finishedAt` (= its `endsAt`) plus a few minutes
 *   the server sets. Sent only while that window is open by the server's clock;
 *   `null` otherwise, and as soon as anything closes it early: the person books
 *   another session with this advisor (`session.updated` carries the trial again
 *   with `null`), or extends it. Absent — a server older than `v0.47.0`, no
 *   window. Show the extension after the end only while
 *   `serverNow < extendableUntil`; never derive the rule yourself — the server
 *   may still refuse (the advisor got booked meanwhile, the person is busy):
 *   409, read the session again.
 *
 * Extending in the window **reopens** the session — the one way a `FINISHED`
 * session becomes `ACTIVE` again: `status` `ACTIVE`, `endsAt` = now + the
 * minutes (not the old end + the minutes), `finishedAt` and `finishReason`
 * `null`, `bookedMinutes` = the trial's minutes + the extension, the first
 * extension's price (the first-session offer, as during the trial), and the
 * chat gets a `session_started` marker. A card top-up for it may lean on the
 * trial's Terms consent in the window too (`CardTopUpRequest.termsConsentSessionId`).
 *
 * The "ends soon" push (`SessionEndingPushData`) comes only once the countdown
 * runs, and so does the extension: before it, `extend` and `extension-pricing`
 * are 409 `TRIAL_NOT_STARTED`. `Session.status` and `finishReason` keep their values: an ended trial is
 * `FINISHED` with `EXHAUSTED` (the time ran out) or `ENDED_EARLY` (the person
 * ended it). The session costs nothing (`costMinor` 0 until an extension) and
 * its `discountKind` is `'trial'`.
 */
export const SessionTrial = z.object({
  minutes: z.number().int().positive(),
  clockStartedAt: z.string().nullable(),
  outcome: z.string().min(1).nullable(),
  extendableUntil: z.string().nullable().optional(),
  waitingFor: z.string().min(1).nullable().optional(),
});
export type SessionTrial = z.infer<typeof SessionTrial>;

export const Session = z.object({
  // Намеренно `z.string()`, а не `SessionId`: это поле ОТВЕТА, значение
  // порождает сервер. Строгий формат существует для проверки ВХОДА — параметра
  // пути; навесив его сюда, мы стали бы отвергать собственные валидные данные
  // при первой же смене генератора идентификаторов (`cuid()` → `uuid()` даёт
  // дефисы). Проверять свой выход строже, чем чужой вход, — не защита.
  id: z.string(),
  advisorId: AdvisorId,
  status: SessionStatus,
  /** Total booked minutes including extensions; booked == paid. */
  bookedMinutes: z.number().int().positive(),
  /** Booking-time snapshot — a later advisor price change never rewrites it. */
  priceMinorPerMinute: z.number().int().positive(),
  /** Total charged so far, credits already applied (booking + every extension). */
  costMinor: z.number().int().nonnegative(),
  /**
   * ISO 8601 — the slot the user booked. Present from the moment of booking and
   * the only timestamp a `SCHEDULED` session has; `rescheduleSession` moves it.
   */
  startsAt: z.string(),
  /**
   * ISO 8601 — when the meter actually began, which is the server's own clock
   * reading at the transition, not the booked time. Null while `SCHEDULED`.
   */
  startedAt: z.string().nullable(),
  /**
   * ISO 8601; moves forward on extend. The app derives its countdown and the
   * near-end "extend" prompt locally from this. The one server warning is the
   * Android push `SessionEndingPushData`, `SESSION_ENDING_LEAD_SECONDS` before
   * it. While `SCHEDULED` this is the planned end (`startsAt` + `bookedMinutes`).
   */
  endsAt: z.string(),
  finishedAt: z.string().nullable(),
  finishReason: SessionFinishReason.nullable(),
  /**
   * The question the user booked with (`BookSessionRequest.question`, trimmed),
   * or null. Set once at booking; reschedule, extend and cancel keep it. Shown
   * back only to its author and, as a private note, to the desk — it is the
   * user's own text, so the server never logs it and erases it with the
   * account. Optional on the wire, always `string | null` after parsing: a
   * server that predates `v0.24.0` still satisfies the schema.
   */
  question: z.string().nullable().default(null),
  /**
   * Which discount the **booking** took (`v0.41.0`, `AURAF-0025`): one of
   * `SESSION_DISCOUNT_KINDS` today, a plain string as in
   * `SessionPriceDiscount.kind`, so that a kind added later cannot break
   * parsing in a released client. Null — booked with no discount. Extensions
   * keep it (the extension ladder is not a booking's kind). A cancelled
   * session keeps it too, even when a full refund gave the first-session offer
   * back — whether the offer is available again is
   * `WalletResponse.firstSessionOffer`.
   *
   * Absent from a server older than `v0.41.0` — deliberately no default, so
   * that "unknown" stays apart from "no discount".
   */
  discountKind: z.string().min(1).nullable().optional(),
  /**
   * The free trial (`v0.45.0`, `AURAT-0273`, BFF `AURAT-0274`): `null` — not a
   * trial; absent — a server older than `v0.45.0`. See `SessionTrial`.
   */
  trial: SessionTrial.nullable().optional(),
});
export type Session = z.infer<typeof Session>;

/**
 * One line of the desk's text from a client (`v0.46.0`): trimmed, at most `max`
 * characters, and no line break of any kind — no control character, no U+2028
 * or U+2029 — so it can never step out of the line the desk quotes it on. An
 * empty one is no value (see `SessionQuizContext`).
 */
const deskLine = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .regex(/^[^\p{Cc}\p{Zl}\p{Zp}]*$/u, 'must be a single line of text');

/** The longest `SessionQuizContext.topic`, after trimming. */
export const SESSION_QUIZ_TOPIC_MAX_LENGTH = 60;
/** The longest `SessionQuizContext.situation`, after trimming. */
export const SESSION_QUIZ_SITUATION_MAX_LENGTH = 120;
/** The longest `SessionQuizContext.pickedQuestion`, after trimming — a question's. */
export const SESSION_QUIZ_PICKED_QUESTION_MAX_LENGTH = 250;

/**
 * What the web quiz asked the person (`v0.46.0`, `AURAT-0276`), for the
 * advisor's eyes only: stored with the session and shown in the desk's private
 * note when it is booked and when it starts. **Never returned** — not on
 * `Session`, not anywhere: the person sees only their own `question`.
 *
 * The labels are **English**, the desk's language (the chatter reads the
 * person's language from the conversation). Every field is optional, and an
 * empty or whitespace-only one is no field — like `question`. The person's
 * name, birth date and sign are **not** here: the server reads them from the
 * profile, which the quiz has already filled.
 *
 * Only the shape is refused (400): a label too long or not one line, a
 * `cardId` that is no card id. A well-formed `cardId` the deck does not know
 * books all the same; the note just has no card.
 */
export const SessionQuizContext = z.object({
  /** The area chosen, as the desk reads it: "Love". */
  topic: deskLine(SESSION_QUIZ_TOPIC_MAX_LENGTH).optional(),
  /** The situation chosen: "It's complicated". */
  situation: deskLine(SESSION_QUIZ_SITUATION_MAX_LENGTH).optional(),
  /**
   * The ready question picked, in English. Absent when the person wrote their
   * own: their words are `question`.
   */
  pickedQuestion: deskLine(SESSION_QUIZ_PICKED_QUESTION_MAX_LENGTH).optional(),
  /** The card of the day turned over in the quiz; the server adds its name and keywords. */
  cardId: TarotCardId.optional(),
});
export type SessionQuizContext = z.infer<typeof SessionQuizContext>;

/**
 * Body of `POST /v1/advisors/:advisorId/sessions` — **exactly one** of a slot
 * or `startNow`.
 *
 * `startsAt` is the scheduled path: a slot availability offered, re-checked by
 * the server because it can be taken between the read and the booking.
 *
 * `startNow` is the instant path, and it is a **flag rather than a timestamp**
 * on purpose: a client-sent "now" is already in the past by the time the
 * request lands, so accepting one would mean a tolerance window the width of
 * the network. The server stamps the start from its own clock.
 *
 * Neither field is a default for the other. A missing `startsAt` is never read
 * as "now" — that would turn a forgotten field into a charged, running session.
 *
 * `idempotencyKey` is client-generated: replaying it must never debit twice.
 * A repeat with the same key answers with the **original** session (its current
 * state) and the current balance, *before* the request is checked — a lost
 * response never becomes a second charge, even once the slot has moved inside
 * the lead time (`AURAT-0109`). The repeat's body is **not** compared: another
 * slot, block or `startNow` still returns the session that was bought. Clients
 * keep the key until a definite outcome, also across a slot change (web
 * `AURAT-0107-005` §4); turning a mismatch into a refusal is a breaking change
 * for them, made only together.
 *
 * `question` (`v0.24.0`, web Ask → `/match` → Book) is what the user wants the
 * advisor to prepare for. Optional: missing, empty or whitespace-only all mean
 * "no question", not a refusal; at most 250 characters after trimming. It
 * travels to the desk with the booking and comes back on `Session.question`.
 * A replay keeps the **original** question — like the slot and the block, the
 * repeat's question is neither compared nor written.
 */
export const BookSessionRequest = z
  .object({
    startsAt: z.string().optional(),
    startNow: z.boolean().optional(),
    minutes: z.number().int().positive(),
    idempotencyKey: z.string().uuid(),
    question: z.string().trim().max(250).optional(),
    /**
     * What the client showed it would cost (`SessionPricing.blocks[].costMinor`,
     * `AURAT-0147`) — the most it agreed to pay (`v0.42.0`, `AURAT-0257`). When
     * the price decided in the booking's transaction is **above** it — a
     * campaign ended or was switched off in between — nothing is charged and the
     * answer is 409 with `code: SESSION_PRICE_CHANGED`: re-read the price and
     * show it. A **lower** price — a top-up made for this booking lifted the
     * moon level, a campaign started — is charged as it is: after success show
     * what the response says was charged (`session.costMinor`,
     * `session.discountKind`, `balanceMinor`), not the quote. Absent, the
     * server's price is charged as before.
     */
    expectedCostMinor: z.number().int().nonnegative().optional(),
    /**
     * The empty box before the button was ticked (`v0.35.0`, `AURAT-0216`):
     * `booking-v1` with `startsAt`, `now-v1` with `startNow` — another act's
     * version is 400 `consent_invalid`. Sent only when ticked (see
     * `consent.ts`). Optional on the wire: the app's old versions do not send
     * it and are never refused for that; from the web the server may require
     * it (400 `consent_required`). A replay keeps the **original** consent —
     * like the question, the repeat's one is neither compared nor written.
     */
    consent: SessionConsent.optional(),
    /**
     * Book the free trial (`v0.45.0`, `AURAT-0273`): `minutes` is the trial
     * block's (`SessionPricing.blocks[]` with `trial: true`), nothing is
     * charged, and no `consent` is needed — there is nothing to pay or to
     * withdraw from (one sent is still checked and kept). Slot or `startNow`
     * as for any booking. When the server offers no trial to this person —
     * switched off, already had, ever paid, one already booked — the answer is
     * 409 `TRIAL_UNAVAILABLE` and nothing is booked. Only for a client that
     * read the trial block (`?trial=1`).
     */
    trial: z.literal(true).optional(),
    /**
     * The Terms box in the trial's sheet was ticked (`v0.45.0`, `AURAT-0273`):
     * `terms-v1`. Only with `trial: true` — on any other booking it is 400
     * `consent_invalid`. Stored with the trial; a card payment for an extension
     * of this session can then rely on it (`CardTopUpRequest.termsConsentSessionId`)
     * instead of its own Terms box. Optional; a replay keeps the original.
     */
    termsConsent: TermsConsent.optional(),
    /**
     * What the web quiz asked (`v0.46.0`, `AURAT-0276`) — see
     * `SessionQuizContext`. Sent with a booking that came from the quiz,
     * with or without a `question`; never shown back. It is not a question:
     * a trial's waiting windows look at `question` only. A replay keeps the
     * **original** — like the question, the repeat's one is neither compared
     * nor written.
     */
    quiz: SessionQuizContext.optional(),
  })
  .refine(
    request => (request.startNow === true) !== (request.startsAt !== undefined),
    {
      message: 'send exactly one of startsAt or startNow: true',
      path: ['startsAt'],
    },
  );
export type BookSessionRequest = z.infer<typeof BookSessionRequest>;

/**
 * `ApiError.code` of the 409 when the price went up above `expectedCostMinor`
 * (booking or extension); a lower price is never refused (`v0.42.0`).
 */
export const SESSION_PRICE_CHANGED = 'session_price_changed';

/**
 * `ApiError.code` of the 409 when a booking asks for the free trial
 * (`BookSessionRequest.trial`) and the server offers none to this person
 * (`v0.45.0`). Re-read the price (`?trial=1`) and the wallet's `trial`.
 */
export const TRIAL_UNAVAILABLE = 'trial_unavailable';

/**
 * `ApiError.code` of the 409 when a free trial is extended — or its extension
 * priced — before the advisor's first reply started its countdown (`v0.45.0`,
 * owner, `AURAT-0273`): nothing is sold until then, so show the extension only
 * once `SessionTrial.clockStartedAt` is set. Also the answer to a card top-up
 * that leans on this trial's Terms consent (`termsConsentSessionId`) too early.
 */
export const TRIAL_NOT_STARTED = 'trial_not_started';


/**
 * Body of `POST /v1/sessions/:sessionId/extend` — more minutes on the session
 * that is already running, which is a different act from booking one and needs
 * no slot. The one session that is not running and still takes it is a free
 * trial inside its window (`SessionTrial.extendableUntil`, `v0.47.0`).
 *
 * The same `idempotencyKey` answers with the original extension (the session's
 * current state, the current balance) before the request is checked, also after
 * the session has ended (`AURAT-0109`). Unlike booking, `minutes` **is**
 * compared: the same key with other minutes, or the booking's own key, is 409.
 */
export const ExtendSessionRequest = z.object({
  minutes: z.number().int().positive(),
  idempotencyKey: z.string().uuid(),
  /**
   * The box of this extension (`v0.35.0`, `AURAT-0216`): `extension-v1`, its
   * own for every extension — the schema takes no other act's version.
   * Optional and required the same way as on booking; a replay is answered
   * without comparing it.
   */
  consent: ExtensionConsent.optional(),
  /**
   * What the client showed the extension would cost
   * (`GET /v1/sessions/:sessionId/extension-pricing`, `v0.40.0`) — the most it
   * agreed to pay (`v0.42.0`). When the price decided in the extension's
   * transaction is **above** it — the level fell, a campaign ended, the
   * extension's number moved on — nothing is charged and the answer is 409
   * `SESSION_PRICE_CHANGED`. A **lower** price is charged as it is: after
   * success show the response (`session`, `balanceMinor`), not the quote.
   * Absent, the server's price is charged. A replay is answered before it is
   * compared.
   */
  expectedCostMinor: z.number().int().nonnegative().optional(),
});
export type ExtendSessionRequest = z.infer<typeof ExtendSessionRequest>;

/** Body of `PATCH /v1/sessions/:sessionId` — free up to 4h before the start. */
export const RescheduleSessionRequest = z.object({
  startsAt: z.string(),
});
export type RescheduleSessionRequest = z.infer<typeof RescheduleSessionRequest>;

/** Response of booking, extending and rescheduling: the session and the balance. */
export const BookSessionResponse = z.object({
  session: Session,
  balanceMinor: z.number().int(),
});
export type BookSessionResponse = z.infer<typeof BookSessionResponse>;

/** Response of `POST /v1/sessions/:sessionId/finish` (early end, idempotent). */
export const FinishSessionResponse = z.object({
  session: Session,
});
export type FinishSessionResponse = z.infer<typeof FinishSessionResponse>;

/**
 * Response of `POST /v1/sessions/:sessionId/cancel`.
 *
 * `refundedMinor` is what actually went back to the wallet, computed by the
 * server from the hours remaining — the app renders the figure, it never
 * decides the policy. Cancelling a session that has already started is refused
 * (409), not silently refunded at zero.
 */
export const CancelSessionResponse = z.object({
  session: Session,
  refundedMinor: z.number().int().nonnegative(),
  balanceMinor: z.number().int(),
});
export type CancelSessionResponse = z.infer<typeof CancelSessionResponse>;

/** Response of `GET /v1/advisors/:advisorId/sessions/active`. */
export const ActiveSessionResponse = z.object({
  session: Session.nullable(),
});
export type ActiveSessionResponse = z.infer<typeof ActiveSessionResponse>;

/**
 * Response of `GET /v1/sessions/:sessionId` — one session of the signed-in
 * user, in its current state. Someone else's session and a missing one are the
 * same 404.
 */
export const SessionResponse = z.object({
  session: Session,
});
export type SessionResponse = z.infer<typeof SessionResponse>;

/**
 * Response of `GET /v1/sessions` — every session of the signed-in user, newest
 * `startsAt` first, across all advisors. The Sessions tab splits it into
 * Upcoming (`SCHEDULED` + `ACTIVE`) and Past (`FINISHED`); `CANCELLED` ones are
 * not shown, but are returned so the app never has to infer their absence.
 */
export const SessionsResponse = z.object({
  sessions: z.array(Session),
});
export type SessionsResponse = z.infer<typeof SessionsResponse>;

/**
 * One bookable start time. The server decides what is offerable — a slot inside
 * its own lead time, or one a session of the requested length would not fit
 * into, simply is not `available`, and the app never re-derives that from a
 * clock it does not own.
 */
export const SessionSlot = z.object({
  /** ISO 8601 start. */
  startsAt: z.string(),
  available: z.boolean(),
});
export type SessionSlot = z.infer<typeof SessionSlot>;

/**
 * Query of `GET /v1/advisors/:advisorId/sessions/availability`.
 *
 * `tz` is an IANA zone and decides **only which day a slot is filed under**,
 * never when it happens: the grid is anchored in UTC because occupancy is
 * global — every client has to be talking about the same instants. Omitting it
 * groups by the server's configured zone, so a client whose user is hours away
 * from it sees evening slots listed under the neighbouring day. Send the
 * device's zone.
 *
 * `days` is capped server-side by the booking horizon; asking for more is an
 * error rather than a silent trim.
 */
export const AvailabilityQuery = z.object({
  days: z.coerce.number().int().min(1).max(14).default(14),
  tz: z.string().optional(),
  /**
   * How long the session is. Under interval occupancy a gap can fit ten
   * minutes and not thirty, so `available` answers a different question per
   * duration — send it, and re-read when the user changes the block.
   * Omitted, the server answers for its shortest block, which is the most
   * permissive reading and will over-offer. The free trial's `minutes`
   * (`v0.45.0`) answer for the trial: the window it holds while waiting for the
   * advisor, and the trial's own booking horizon.
   */
  minutes: z.coerce.number().int().positive().optional(),
});
export type AvailabilityQuery = z.infer<typeof AvailabilityQuery>;

/**
 * Response of `GET /v1/advisors/:advisorId/sessions/availability`.
 *
 * Days come back whole — including ones with nothing free — so the date strip
 * can show a day as full rather than hiding it and leaving the user to guess.
 */
export const AvailabilityResponse = z.object({
  /**
   * Whether a session of the query's `minutes` could start **this second**:
   * the advisor free for the whole window, and the caller not already in a
   * live session.
   *
   * The app can derive neither half — it owns neither the server's clock nor
   * any view of other clients' bookings — so without this the quick sheet
   * would offer a "now" that comes back 409.
   */
  instantAvailable: z.boolean(),
  days: z.array(
    z.object({
      /** `YYYY-MM-DD` in the query's `tz`, or the server's zone if none. */
      date: z.string(),
      slots: z.array(SessionSlot),
    }),
  ),
});
export type AvailabilityResponse = z.infer<typeof AvailabilityResponse>;

/**
 * Which discount a priced block carries (`AURAT-0147`). `pct` is the label's
 * figure; the money is `creditMinor`. `label` is the campaign's ("Winter
 * sale"), `null` for the first-session offer and the moon level, whose wording
 * the client owns. `loyalty` (`v0.40.0`, `AURAF-0025`) — the moon level, named
 * by `loyaltyLevel`. `trial` (`v0.45.0`) — the free trial's block, `pct: 100`, and
 * `Session.discountKind` of a trial session.
 */
export const SESSION_DISCOUNT_KINDS = ['first_session', 'campaign', 'loyalty', 'trial'] as const;
export type SessionDiscountKind = (typeof SESSION_DISCOUNT_KINDS)[number];

export const SessionPriceDiscount = z.object({
  /**
   * One of `SESSION_DISCOUNT_KINDS` today. A plain string so that a kind added
   * later cannot break parsing the price in a released client — an unknown one
   * is shown as a plain saving.
   */
  kind: z.string().min(1),
  pct: z.number().int().min(1).max(100),
  /**
   * The campaign's name for its sale, as `AppConfigDiscount.label`: in the
   * request language when translated, English otherwise (`AURAT-0189`).
   */
  label: z.string().min(1).nullable(),
  /** The language `label` is written in; `en` when absent (older than `v0.30.0`) or `label` is null. */
  labelLanguage: z.string().min(1).default('en'),
  /**
   * With `kind: 'loyalty'` (`v0.40.0`): the moon level that gave it, 1–8 —
   * `LOYALTY_LEVEL_KEYS[loyaltyLevel − 1]`. Absent for other kinds.
   */
  loyaltyLevel: z.number().int().min(1).optional(),
});
export type SessionPriceDiscount = z.infer<typeof SessionPriceDiscount>;

/** The extension ladder's share of an extension's price (`AURAD-0027`). */
export const ExtensionDiscount = z.object({
  ordinal: z.number().int().min(1),
  pct: z.number().int().min(1).max(25),
});
export type ExtensionDiscount = z.infer<typeof ExtensionDiscount>;

/**
 * Response of `GET /v1/advisors/:advisorId/sessions/pricing` — display-only
 * figures read from the same source the debit uses, so the app shows exactly
 * what the server will charge. An advisor with no registered price is not
 * bookable at all (404), never billed at some default.
 *
 * The breakdown is per duration so the app never derives one block's total from
 * another's: the first-session discount rounds per block (`AURAF-0017`), and the
 * figures here are the ones the debit uses.
 *
 * Also the response of `GET /v1/sessions/:sessionId/extension-pricing`
 * (`v0.40.0`): the same shape for the next extension of that running session —
 * or of a free trial inside its window (`v0.47.0`) — no first-session offer
 * (except a free trial's first extension), the extension ladder in `extensionDiscount` and
 * `extensionLadderPct`, and exactly what `extend` will debit.
 */
export const SessionPricing = z.object({
  priceMinorPerMinute: z.number().int().positive(),
  blocks: z.array(
    z.object({
      minutes: z.number().int().positive(),
      /** `priceMinorPerMinute × minutes`, before any discount. */
      subtotalMinor: z.number().int().positive(),
      /**
       * First-session discount, `subtotalMinor − costMinor`; 0 while the offer
       * is not active for this user. Named `credit` for the builds that shipped
       * when it was a flat $5.
       */
      creditMinor: z.number().int().nonnegative(),
      /** What the wallet will actually be debited — never recomputed app-side. */
      costMinor: z.number().int().nonnegative(),
      /**
       * Whose discount `creditMinor` is (`AURAT-0147`): the first-session offer
       * or a seasonal campaign — the server takes the bigger of the two, never
       * both, and a tie goes to the campaign. `null` with no discount. Absent
       * from a server older than v0.27.0, where any discount is the offer.
       */
      discount: SessionPriceDiscount.nullable().optional(),
      /**
       * Only in `GET /v1/sessions/:sessionId/extension-pricing` (`v0.40.0`,
       * `AURAD-0027`): the extension ladder's share of this extension. It adds
       * to `discount` (the bigger of the level and a campaign) — the one place
       * discounts stack — up to 50% together. `ordinal` is this extension's
       * number in the session; `pct` is how much the ladder added to the base
       * after the cap — below the cap it equals the ladder's step. Null when
       * the ladder added nothing (off, or a campaign already at 50% or more).
       * `creditMinor` / `costMinor` are the totals.
       */
      extensionDiscount: ExtensionDiscount.nullable().optional(),
      /**
       * The free trial's block (`v0.45.0`, `AURAT-0273`) — sent only to a
       * request with `?trial=1` (`SessionPricingQuery`) while this person can
       * have the trial, and first in `blocks`. `minutes` are the free minutes,
       * `costMinor` 0, `creditMinor` = `subtotalMinor`, `discount`
       * `{ kind: 'trial', pct: 100 }`. Book it with `BookSessionRequest.trial`.
       * Absent on every other block.
       */
      trial: z.literal(true).optional(),
    }),
  ),
  /**
   * Only in `extension-pricing` (`v0.40.0`): the ladder's steps in order of
   * extensions — from the last step on, the last one applies. Null while the
   * ladder is off. The current cell is `extensionDiscount.ordinal`; clients
   * draw the ladder from this and never keep their own copy.
   */
  extensionLadderPct: z.array(z.number().int().min(1).max(100)).nullable().optional(),
});
export type SessionPricing = z.infer<typeof SessionPricing>;

/**
 * Query of `GET /v1/advisors/:advisorId/sessions/pricing` (`v0.45.0`), beside
 * `lang`. `trial=1` — the client can book the free trial, so the server adds
 * its block (`blocks[].trial`) when this person can have one. A client that
 * does not send it never sees a $0 block.
 */
export const SessionPricingQuery = z.object({
  trial: z.literal('1').optional(),
});
export type SessionPricingQuery = z.infer<typeof SessionPricingQuery>;

/**
 * An invitation to continue the reading in a paid private session, laid out by
 * the chatter in the thread (`AURAF-0013`). Carried on the message that offered
 * it — see `Message.sessionInvite`.
 *
 * **It carries nothing, and that is the whole shape of it in v1.** Its presence
 * on a message is the entire payload: this message is an invitation, draw the
 * card. No duration, no price — a decision, not an omission (`AURAF-0013`,
 * owner, 01.09):
 *
 * - **No duration**, because the app has no default one to agree with. The
 *   booking sheet preselects the *shortest block the server returned for that
 *   advisor*, which differs between advisors, so a number on the card would
 *   either be invented and disagree with the sheet a tap later, or cost a
 *   pricing request per invitation in the feed.
 * - **No price**, and this one is permanent regardless of what is decided about
 *   duration: a price typed by a chatter is a price that can be mistyped. The
 *   server resolves money from the advisor's tariff, never from a message.
 *
 * An **object rather than a boolean**, deliberately, for the one thing an empty
 * object buys: `minutes` (or anything else) can be added to it additively,
 * while `boolean → object` would break every client already parsing the field.
 * The card's numbers are named by the booking sheet the button opens.
 */
export const SessionInvite = z.object({
  /**
   * ISO 8601 — only on the booking card of Aura's AI assistant (`v0.52.0`,
   * BFF `AURAT-0300`; the message has `assistant`): when the advisor is back.
   * A hint, not a slot: the booking sheet preselects the first free slot at or
   * after it; with none, it behaves as without the field. A chatter's card
   * never carries it.
   */
  startsAt: z.string().optional(),
});
export type SessionInvite = z.infer<typeof SessionInvite>;

/**
 * How long before a paid session's end it "ends soon" (`AURAT-0264`,
 * `AURAT-0268`): the app's alert and extend prompt, and the BFF's
 * `session.ending` push. One number for both sides.
 */
export const SESSION_ENDING_LEAD_SECONDS = 120;

/**
 * FCM `data` of the "your paid session ends soon" push (`AURAT-0268`) —
 * Android only, high priority, data-only: no `notification`, the app shows it
 * as its own alert in the person's language (`AURAT-0264`, id
 * `session-<sessionId>`). iOS gets none: its local alert is not delayed.
 *
 * The BFF sends it `SESSION_ENDING_LEAD_SECONDS` before `endsAt` of an
 * `ACTIVE` session, and only while that session is still running with this
 * very `endsAt` — an extension moves the push with the end, an early end or
 * the end itself cancels it. Its FCM time-to-live runs out at `endsAt`; one
 * that still arrives late is the app's to drop by `endsAt`.
 *
 * `sessionId` is a value the server made, so it is `z.string()` like
 * `Session.id`, not the stricter `SessionId` meant for input.
 * A client built before this push drops it as an unknown `type`.
 */
export const SessionEndingPushData = z.object({
  type: z.literal('session.ending'),
  advisorId: AdvisorId,
  sessionId: z.string().min(1),
  /** ISO 8601 — the session's end as of the push, the server's clock. */
  endsAt: z.string().datetime({ offset: true }),
});
export type SessionEndingPushData = z.infer<typeof SessionEndingPushData>;

/** Builds the FCM `data` of the push — the one encoding both sides share. */
export function toSessionEndingPushWire(input: {
  advisorId: string;
  sessionId: string;
  endsAt: string;
}): SessionEndingPushData {
  return {
    type: 'session.ending',
    advisorId: input.advisorId,
    sessionId: input.sessionId,
    endsAt: input.endsAt,
  };
}

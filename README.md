# @aura/contracts

Shared **Zod schemas + TypeScript types** for the boundary between the Aura mobile
app (`aura-app`) and the Aura BFF (`aura-bff`). One definition, imported by both —
so a change to the contract is a **compile-time break on both sides** instead of a
silent runtime drift (`AURAD-0006`).

Every schema is grounded in a ratified decision in the shared `aura-missus` brain
(`AURAI-0002`, `AURAD-0001/0002/0003`, `AURAF-0007`). This package holds the
**contract shapes only** — no business logic, no I/O. Deliberate exceptions:
`season-contrast` and `season-copy`, pure rules both sides must agree on — the
server refuses a season by them, the clients draw by them (see `v0.27.0`) — and
`zodiac`, the one table of sign boundaries (see `v0.46.0`).

## What's inside

| Module | Shapes | Grounding |
|---|---|---|
| `money` | `Currency` (USD) | AURAD-0002 |
| `advisor` | `AdvisorId`, `Advisor`, `AdvisorReview`, `AdvisorCategory`, `AdvisorsResponse` | AURAD-0001, AURAT-0013, AURAF-0014 |
| `chat` | `Message`, `MessageDirection` (`user`/`advisor`/`system`), `MESSAGE_MARKERS`, `AdvisorAway`, `MessageTranslation`, `MessageTranslationUpdate`, `SendMessageRequest`, `HistoryQuery`/`HistoryResponse`, `ConversationSummary`/`ConversationsResponse`, `WsServerEvent`, `MessagePushData`, `AnnouncementPushData`, `PUSH_TAP_ACTIONS`, `AnnouncementWebPushData`, `ANNOUNCEMENT_PUSH_TYPE`, `ANNOUNCEMENT_WEB_TITLE_MAX`, `ANNOUNCEMENT_WEB_BODY_MAX`, `toAnnouncementWebPushWire` | AURAI-0002, AURAD-0001/0003, AURAF-0018, AURAF-0023, AURAF-0024, AURAT-0236, AURAT-0243, AURAT-0290, AURAT-0300 |
| `chat-settings` | `ChatSettings` (+ `assistant`), `ChatConsent`, `CHAT_CONSENT_VERSION`, `ChatSettingsPatchRequest` (+ `assistantEnabled`, `assistantConsent`), `ChatSettingsRefusalCode` | AURAF-0024, AURAI-0012, AURAF-0026 |
| `assistant` | `AssistantConsent`, `AssistantConsentSource`, `AssistantConsentVersion`, `ASSISTANT_CONSENT_VERSIONS`, `ASSISTANT_CONSENT_SOURCES`, `ASSISTANT_CONSENT_TEXTS`, `ASSISTANT_DISPLAY_NAME` | AURAF-0026, AURAT-0299, AURAT-0300 |
| `device` | `DeviceToken`, `DevicePlatform`, `RegisterDeviceRequest`, `APP_PLATFORM_HEADER`, `AppPlatform` | AURAF-0007-002, AURAT-0241, AURAT-0290 |
| `session` | `Session`, `SessionStatus`, `SessionFinishReason`, `SessionPricing`, `SessionInvite`, book/extend/finish/active requests + responses, `SessionResponse`, `SessionPriceDiscount`, `SESSION_DISCOUNT_KINDS`, `SESSION_PRICE_CHANGED`, `SessionEndingPushData`, `toSessionEndingPushWire`, `SESSION_ENDING_LEAD_SECONDS`, `SessionQuizContext`, `SESSION_QUIZ_*_MAX_LENGTH`, `SessionTrial`, `SESSION_TRIAL_OUTCOMES`, `TRIAL_WAITING_FOR` | AURAD-0002, AURAT-0008, AURAF-0013, AURAF-0020, AURAT-0268, AURAT-0276, AURAT-0303, AURAT-0300 |
| `wallet` | `WalletResponse`, `FirstSessionOffer`, `TopUpRequest`, `TopUpResponse`, `GooglePlayTopUpRequest`, `GooglePlayTopUpResponse`, `AppleTopUpRequest`, `AppleTopUpResponse` | AURAD-0002, AURAT-0007, AURAD-0010, AURAD-0017, AURAF-0017 |
| `card-top-up` | `CardTopUpRequest` (+ `adAttribution`), `CardCheckoutUi`, `CardTopUpResponse`, `CardTopUpStatus`, `CardTopUpStatusResponse`, `CardTopUpCancelReason`, `CardTopUpCancelRequest`, `CardTopUpLeaveAnswer`, `CardTopUpLeaveContext`, `CardTopUpLeaveAskedOn`, `CardTopUpLeaveRequest`, `CARD_TOP_UP_LEAVE_TEXT_MAX_LENGTH`, `CARD_TOP_UP_MIN_USD`, `CARD_TOP_UP_MAX_USD`, `CARD_TOP_UP_AMOUNT_INVALID`, `CARD_TOP_UP_RETURN_PATH_INVALID`, `CARD_TOP_UP_PAYMENT_CONFLICT`, `CARD_TOP_UP_TOO_MANY_STARTS` | AURAD-0023, AURAT-0207, AURAT-0208, AURAT-0211, AURAT-0212, AURAT-0213, AURAT-0295, AURAT-0312, AURAT-0321 |
| `consent` | `SessionConsent`, `ExtensionConsent`, `TermsConsent`, `SessionConsentVersion`, `TermsConsentVersion`, `BOOKING_CONSENT_VERSIONS`, `NOW_CONSENT_VERSIONS`, `EXTENSION_CONSENT_VERSIONS`, `TERMS_CONSENT_VERSIONS`, `SESSION_CONSENT_TEXTS`, `CONSENT_REQUIRED`, `CONSENT_INVALID` | AURAD-0024, AURAT-0216, AURAT-0218 |
| `email` | `MarketingConsent`, `MarketingConsentSource`, `MarketingConsentVersion`, `MARKETING_EMAIL_CONSENT_VERSIONS`, `MARKETING_CONSENT_SOURCES`, `MARKETING_EMAIL_CONSENT_TEXTS`, `EmailUnsubscribeRequest`, `EMAIL_UNSUBSCRIBE_PATH` | AURAT-0285, AURAT-0287 |
| `ad-attribution` | `AdAttribution`, `AdConsent`, `AdConsentDecision`, `AdConsentVersion`, `AdFirstTouch`, `AdFbc`, `AdFbp`, `AdAttributionResponse`, `AD_CONSENT_VERSIONS`, `AD_CONSENT_TEXTS` | AURAI-0015, AURAT-0227, AURAT-0228 |
| `pay-leave` | `PayLeaveContext`, `PAY_LEAVE_TEXT_MAX_LENGTH` (shared by `card-top-up`, `store-leave`, `trial-leave` and `pay-question`) | AURAT-0312, AURAT-0314, AURAT-0321 |
| `store-leave` | `StoreLeaveAnswer`, `StoreLeaveRequest` | AURAT-0313, AURAT-0314 |
| `trial-leave` | `TrialLeaveAnswer`, `TrialLeaveRequest` | AURAT-0315, AURAT-0321 |
| `pay-question` | `PayQuestion`, `PayQuestionResponse` | AURAT-0315, AURAT-0321 |
| `envelope` | `ApiError` | AURAI-0002 |
| `profile` | `ProfileResponse` (+ `chat`), `ProfilePatchRequest` (+ `marketingConsent`, `timeZone`), `Email`, `BirthDate`, `TIME_ZONE_MAX_LENGTH` | AURAF-0015, AURAT-0063, AURAF-0024, AURAT-0287 |
| `tarot` | `TarotCard`, `TarotCardId`, `LocalDate`, `DailyCardQuery`, `DailyCardResponse`, `MarkDailyCardDrawnRequest`, `DailyCardClaim`, `GuestDailyCardResponse`, `ClaimDailyCardRequest` | AURAD-0012, AURAT-0049, AURAT-0272 |
| `zodiac` | `ZodiacSign`, `ZODIAC_SIGNS`, `ZODIAC_SIGN_DATES`, `ZodiacMonthDay`, `zodiacSignOf` | AURAT-0039, AURAT-0238, AURAT-0276 |
| `account` | `AccountDeletionRefusalCode`, `ACCOUNT_DELETED` | AURAT-0042 |
| `promo` | `RedeemPromoCodeRequest`, `RedeemPromoCodeResponse`, `PromoCodeRefusalCode` | AURAF-0021, AURAT-0143, AURAF-0022, AURAT-0146 |
| `app-config` | `AppConfigResponse`, `AppConfigSeason`, `AppConfigPromo`, `AppConfigDiscount`, `AppConfigDisabledLanguages`, `SeasonPalette`, `HexColor`, `HEX_COLOR_PATTERN`, `SEASON_TOKENS`, `SEASON_EFFECTS` | AURAF-0022, AURAT-0147, AURAT-0150, AURAF-0023 |
| `language` | `LANGUAGES`, `Language`, `SOURCE_LANGUAGE`, `LANGUAGE_QUERY_PARAM`, `isLanguage` | AURAF-0023, AURAI-0010, AURAT-0168 |
| `season-copy` | `SeasonCopy`, `SEASON_COPY_KEYS`, `SEASON_COPY_LIMITS`, `SEASON_COPY_TRANSLATED_LIMITS`, `SEASON_PLACEHOLDERS`, `SEASON_COPY_PLACEHOLDERS`, `fillSeasonCopy`, `formatSeasonAmount`, `seasonPlaceholdersIn` | AURAT-0147, SEASONAL.md, AURAT-0189 |
| `season-contrast` | `SEASON_CONTRAST_PAIRS` (P1–P20), `checkSeasonPalette` (a partial palette too — the table of a draft), `seasonPalettePasses` (a whole palette, every pair), `contrastRatio` | AURAD-0022, AURAT-0150 |

Every shape mirrors a route the BFF actually serves. **Money is always an
integer of minor units** on the field that owns it (`balanceMinor`,
`costMinor`, `priceMinorPerMinute`, `amountMinor`) — no money object, no
floats. Session and wallet shapes were aligned to the as-built BFF in
`v0.3.0` (`AURAT-0010`); `presence.update` / `typing.update` in
`WsServerEvent` are forward contracts the BFF starts emitting in `AURAT-0009`;
the chat-translation shapes of `v0.31.0` are forward contracts too, until the
BFF's chat-settings and translation pipeline ship (`AURAF-0024`).

`v0.56.0` adds **what stopped a person after a free trial**, and lets the server
say whom to ask (BFF `AURAT-0321`, web `AURAT-0315`). `GET
/v1/wallet/pay-question` answers `PayQuestionResponse { question }`: a trial that
ran with no attempt to pay after it (`kind: 'trial'`), a card payment whose tab
was closed (`kind: 'payment'`), or `null` — at most one question a week per
person. The trial's answer goes to `POST /v1/sessions/:sessionId/leave-answer`
as `TrialLeaveRequest { answer, text? }`, with two answers of its own,
`trial_enough` and `did_not_see`; the payment's goes to its existing route, with
the new optional `CardTopUpLeaveRequest.askedOn: 'return'`. New card attempts
send `CardTopUpRequest.context` — what they pay for — and are never refused for
it. Additive; an older server answers `404` to both routes and drops the new
fields.

`v0.55.0` adds **why a person left a store payment** in the mobile app (BFF
`AURAT-0314`, app `AURAT-0313`): `POST /v1/wallet/top-ups/store/leave-answer`
takes `StoreLeaveRequest { leaveId, answer, context, productId, storeOpened,
text? }` and answers `204`. The question is the card's one, with
`StoreLeaveAnswer.store_payment` in place of `card_trust`; there is no attempt
behind it, so the client mints `leaveId`, one per showing, and sends
`answer: null` when the question is shown, then the answer. The amount is the
server's own for `productId`. `PayLeaveContext` and `PAY_LEAVE_TEXT_MAX_LENGTH`
are the neutral names for what both questions share; `CardTopUpLeaveContext` and
`CARD_TOP_UP_LEAVE_TEXT_MAX_LENGTH` stay, with the same values. Additive; an
older server answers `404`, so the client asks only after the server ships.

`v0.54.0` lets a person who left a card payment **say why in their own words**
(BFF `AURAT-0312`, web `AURAT-0311`): `CardTopUpLeaveAnswer` gains `other`, and
`CardTopUpLeaveRequest` gains `text` — trimmed, 1 to
`CARD_TOP_UP_LEAVE_TEXT_MAX_LENGTH` (300) characters, required with `other` and
refused (`400`) with any other answer or `null`. Additive; a server on
`v0.53.0` answers `400` to `other`, so the client offers it only after the
server ships.

`v0.53.0` adds **why a person left a card payment** (BFF `AURAT-0312`, web
`AURAT-0311`): `POST …/top-ups/card/:paymentId/leave-answer` takes
`CardTopUpLeaveRequest { answer, context }` and answers `204`. `answer: null`
says the question was shown; a second call brings a `CardTopUpLeaveAnswer` —
`too_expensive`, `not_now`, `expected_free`, `trial_not_for_me`, `card_trust` or
`payment_problem`. `CardTopUpLeaveContext` — `trial_extension`, `extension`,
`booking` or `top_up` — is the client's word, for reports only. The body is
strict (`400` on an unknown value); the attempt's status and the money never
change. Additive; an older server answers `404`.

`v0.52.0` adds **Aura's AI assistant**, which answers while no advisor is
online (`AURAF-0026` stage 2; BFF `AURAT-0300`, web `AURAT-0301`, app
`AURAT-0302`). "Your advisor is away" is a **state of the conversation, not a
message**: `AdvisorAway { backAt, assistant }` — when the advisors are back by
their schedules, and whether the card may offer the button "Ask Aura's AI
assistant" — rides on `ConversationSummary.advisorAway` and
`HistoryResponse.advisorAway` while a break is open, and the new socket event
`advisor.away` carries every change (`null` when it closes). The client draws
the card above the composer; it is never in the history. `Message.assistant:
true` marks the assistant's own message (`direction` stays `'advisor'`), signed
`ASSISTANT_DISPLAY_NAME`; `MessagePushData.assistant: 'true'` titles its push;
`SessionInvite.startsAt` is the assistant's booking card's hint of a time. The
consent is its own (`assistant.ts`: `assistant-v1`, places `away_card` and
`profile`) and travels in `PATCH /v1/me/chat-settings` as `assistantEnabled` +
`assistantConsent`; `ChatSettings.assistant { enabled, available }` reads it
back. Additive: an older client drops the unknown event and fields, shows the
assistant as the advisor's bubble (its first message says it is an AI), and
never shows the button — so the assistant never answers it unasked.

`v0.51.0` makes a **free trial count only while both are in the chat** (BFF
`AURAT-0303`, web `AURAT-0304`, app `AURAT-0305`): `SessionTrial.waitingFor` —
`advisor` (the advisor's first reply, as before) or `you` (the advisor answered
while the person was away; the free minutes start with the person's reply), a
plain string with `TRIAL_WAITING_FOR`, absent from an older server — read it as
`advisor`; and `SESSION_TRIAL_OUTCOMES` gains `away` — the person did not come
back within the hours the server sets, the trial is available again (once).
Additive: an older client keeps showing "joining" while the trial waits for the
person, and treats `away` as an unknown outcome.

`v0.50.0` adds **why a card top-up was closed** (BFF `AURAT-0295`, web
`AURAT-0291`): `POST …/top-ups/card/:paymentId/cancel` takes an optional body,
`CardTopUpCancelRequest { reason? }`, with `CardTopUpCancelReason` — `closed`,
`amount`, `window`, `ttl`, `handoff`, `load_failed`, `stale` or `returned` — so
the server tells a person who left from a sheet the client let go. The server never
refuses a cancel because of `reason`: a value it does not know counts as none.
Additive: the call without a body is unchanged; an older server ignores the
body, so the web may send it at once.

`v0.49.0` adds **push notifications in a web browser** (BFF `AURAT-0290`, web
`AURAT-0289`): `RegisterDeviceRequest.platform` takes `DevicePlatform`, now
`ios`, `android` or `web` — a browser's ordinary FCM token from the same
Firebase project. A browser gets every push data-only and its service worker
draws it: the advisor's reply (`MessagePushData`), the session ending soon
(`SessionEndingPushData`) and a push a person wrote, service or offer, as
`AnnouncementWebPushData` — `type: 'announcement'`, `title`, `body` and the tap
of `AnnouncementPushData`, built by `toAnnouncementWebPushWire`; never the
silent `WalletChangedPushData`. The table of what each platform gets is in
`device.ts`. `AppPlatform` (the app's header) is unchanged. Additive: an older
server refuses `platform: 'web'`, so the web registers only once the BFF on
`v0.49.0` is out; the app is unaffected.

`v0.48.0` adds **email updates with a record of consent** (BFF `AURAT-0287`,
spec `AURAT-0285`): `ProfilePatchRequest.marketingConsent` (`MarketingConsent
{ version, language, source }`, `source` one of `signup`, `profile`,
`trial_end`) travels with `marketingOptIn` and names the text and the place the
switch was pressed with — the server records every switch, on and off;
`MARKETING_EMAIL_CONSENT_TEXTS` holds the English of each place of
`marketing-email-v1`. `ProfilePatchRequest.timeZone` (IANA, `null` clears) lets
the server send at a sensible hour. `EmailUnsubscribeRequest` is the body of the
public `POST /v1/email/unsubscribe`, sent by the web's page
`EMAIL_UNSUBSCRIBE_PATH` with the token from its fragment. Additive: an older
server refuses the two new fields of the patch (`.strict()`), so a client sends
them only once the BFF on `v0.48.0` is out; an older client never sends them.

`v0.47.0` adds **the window to extend a trial that is over** (BFF `AURAT-0286`,
web `AURAT-0284`): `SessionTrial.extendableUntil` — a trial whose time ran out
and that was never extended can be extended for a few minutes more, at the
first extension's price with the first-session offer; `extension-pricing` and
`extend` take it in that window, and the extension reopens the session
(`ACTIVE` again, `endsAt` = now + the minutes, `outcome` `null` until it ends).
A card top-up may lean on the trial's Terms consent in the window
(`termsConsentSessionId`). No new codes and no new markers: a refusal is 409,
the reopening's divider is `session_started`. Additive: an older server sends
no field — no window; an older client ignores it.

`v0.46.0` adds **the quiz's answers for the desk** (BFF `AURAT-0276`, web
`AURAT-0277`): `BookSessionRequest.quiz` (`SessionQuizContext`) — the topic,
the situation and the ready question picked, as English one-line labels, and
the card of the day's `cardId`. Stored with the session and shown only in the
advisor's private note; never returned — the person sees only their own
`question`, which no longer has to carry the quiz. Not a question for a trial's
waiting windows. Name, birth date and sign are not sent: the server reads them
from the profile. `zodiacSignOf(birthDate)` with `ZODIAC_SIGN_DATES` is the one
table of sign boundaries — the server's for the note, the clients' to adopt in
place of their copies; the `ZodiacSign` values are the ones the app and the web
already use. Additive: an older server drops `quiz`, an older client never
sends it.

`v0.45.0` adds **the free trial** (BFF `AURAT-0274`, spec `AURAT-0273`):
the first minutes of a session free, once, for someone who never paid, counted
from the advisor's first reply. `SessionTrial` on `Session.trial`
(`{ minutes, clockStartedAt, outcome }`, null for a paid session): while
`clockStartedAt` is null the session waits and `endsAt` is the waiting limit,
not an end to count down to; `outcome` is one of `SESSION_TRIAL_OUTCOMES`
(`used`, `unanswered` — given back, `no_show`) as a plain string.
`BookSessionRequest.trial: true` books it (minutes from the trial's block,
nothing charged) with an optional `termsConsent`, only on a trial;
`SessionPricingQuery` (`?trial=1`) puts the trial's block first, flagged
`trial: true`, with `discount.kind` `'trial'` (`SESSION_DISCOUNT_KINDS`);
`WalletResponse.trial` (`FreeTrial { active, minutes }`) is absent while the
trial is off. `CardTopUpRequest.termsConsentSessionId` lets the card payment
for a trial's extension lean on the Terms accepted in its sheet. New 409 codes:
`TRIAL_UNAVAILABLE` (booking a trial the person cannot have) and
`TRIAL_NOT_STARTED` (extending, or paying by card for, a trial before the
advisor's first reply). `MESSAGE_MARKERS` gains `trial_unanswered`, written
instead of `session_finished` when a trial closes unanswered. Additive: the
strict enums (`SessionStatus`, `SessionFinishReason`) are untouched, and a
client built against `v0.44.0` reads a trial as a session it does not know
more about.

`v0.44.0` adds **the guest's card of the day** (BFF `AURAT-0272`, web quiz
`AURAT-0238`): `GuestDailyCardResponse` — `GET /v1/tarot/daily/guest?tz=`,
public, records nothing, `{ card, localDate, claim }` — and
`ClaimDailyCardRequest` — `POST /v1/tarot/daily/claim { claim }` after sign-in,
answered with `DailyCardResponse`: the claimed card already drawn, or the
person's own card of that day if they have one. `DailyCardClaim` is opaque to
clients. Additive: nothing existing changes.

`v0.43.0` adds **the "session ends soon" push** (BFF `AURAT-0268`):
`SessionEndingPushData` — FCM `data` `{ type: 'session.ending', advisorId,
sessionId, endsAt }`, Android only, high priority, data-only — with its builder
`toSessionEndingPushWire`, and `SESSION_ENDING_LEAD_SECONDS` (120), the one
lead both sides use. The BFF sends it that long before `endsAt` of a running
session that was not extended or ended since; the app shows it as its own alert
(`AURAT-0264`, `AURAT-0269`). iOS gets none — its local alert is on time.
Additive: a client built against `v0.42.0` drops the push as an unknown `type`.

`v0.42.0` makes **`expectedCostMinor` a ceiling** (BFF `AURAT-0257`): on
`BookSessionRequest` and `ExtendSessionRequest` it is the most the client agreed
to pay. Only a price **above** it is 409 `SESSION_PRICE_CHANGED`, nothing
charged; a lower one — a top-up made for this booking lifted the moon level —
is charged as it is, and the response (`session.costMinor`,
`session.discountKind`, `balanceMinor`) says what was. After a booking or an
extension, show the response, not the quote. No schema changes — clients built
against `v0.41.0` work as they are. Documentation only.

`v0.41.0` adds **the whole moon ladder and a session's discount kind** (BFF
`AURAT-0254`, `AURAF-0025`): `WalletLoyalty.levels` (every level with its
threshold and percentage, schema `LoyaltyLevel`; `LoyaltyNextLevel` is the same
shape), `Session.discountKind` (the discount the booking took, or null; absent
from an older server), and the corrected doc of `WalletLoyalty.stepDownAt` —
null also when the forecast stops at a rise. Additive.

`v0.40.0` adds **moon levels and the extension ladder** (BFF `AURAT-0248`,
`AURAF-0025`, `AURAD-0027`): `WalletResponse.loyalty` (`WalletLoyalty` — level,
key, discount, topped up in 30 days, next level, the wane forecast `stepDowns`,
`remindersAllowed`, `reachedAt`, spent in 30 days), `LOYALTY_LEVEL_KEYS`, the
discount kind `loyalty` with `loyaltyLevel`, the extension's own price
(`extensionDiscount`, `extensionLadderPct` in `SessionPricing` from
`GET /v1/sessions/:sessionId/extension-pricing`), an optional
`expectedCostMinor` on `ExtendSessionRequest`, and the silent Android ping
`WalletChangedPushData` with its encoder `toWalletChangedPushWire`. Additive.

`v0.39.0` adds the **tap data of a written push** (BFF `AURAT-0243`):
`AnnouncementPushData` — the FCM `data` of a push with a visible title and
text, written in Firebase Console or to one person from the BFF's back office
— and `PUSH_TAP_ACTIONS` (`rate`, `daily-card`, `promo` + `code`), or
`advisorId` for a thread. The values are the ones the app already reads, so
nothing changes for it; every variant is strict, so a mistyped key does not
pass as "just open the app". Additive.

`v0.38.0` adds the **app platform header** (BFF `AURAT-0241`, app `AURAT-0242`):
the app sends `X-Aura-Platform: android | ios` (`APP_PLATFORM_HEADER`,
`AppPlatform`) on every request, so the BFF knows which platform a person
signed up and writes from and can show it to the advisor team. The web sends
no header — the BFF knows it by `Origin`. Additive: a request without the
header is served as before.

`v0.37.0` adds the **conversation list** (BFF `AURAT-0236`, web `AURAT-0237`):
`ConversationsResponse` for the new `GET /v1/conversations` — one
`ConversationSummary` (`advisorId`, `lastMessage`) per advisor the signed-in
person has a visible message with, freshest first, no pagination.
`lastMessage` is the very `Message` the thread serves, same id, so a client
reads a thread only when its last id changed instead of reading every thread.
Closes the BFF debt of having no list (`AURAT-0009`). Additive: v0.36.0
clients never call it.

`v0.36.0` adds **ad attribution on the web** (`AURAI-0015` §4, §10; BFF
`AURAT-0227`, web `AURAT-0228`): the cookie-banner choice `AdConsent`
(`ads-v1`, accepted or rejected, with the browser's time of the press and the
English text in `AD_CONSENT_TEXTS`), the first touch `AdFirstTouch` (UTM, `fbc`
built from `fbclid`, landing path, first visit) and the current `_fbc` / `_fbp`
cookies — together `AdAttribution`. The web sends it to the new `POST
/v1/me/ad-attribution` (answers `AdAttributionResponse`, whose
`completeRegistrationEventId` is the pixel's `eventID` for
`CompleteRegistration`) and in the new optional
`CardTopUpRequest.adAttribution`, which is never a `400`: the server drops a
value it cannot read. `InitiateCheckout` and `Purchase` share the attempt's
`paymentId` as `event_id` with the pixel. Additive: v0.35.0 clients send
nothing and stay valid.

`v0.35.0` adds **consents at the moment of the act** (`AURAD-0024`; BFF, web
and app `AURAT-0216`, web `AURAT-0218`): an optional `consent` on
`BookSessionRequest` (`booking-v1` for a slot, `now-v1` for `startNow`) and on
`ExtendSessionRequest` (`extension-v1` only, `ExtensionConsent`) — the ticked
"I want it now, I cannot withdraw once it has taken place" box — and an
optional `termsConsent`
(`terms-v1`) on `CardTopUpRequest`. The server stores each with its act. New
refusals: `400` `consent_required` (from the web, when the server requires the
consent; never for the app) and `consent_invalid` (another act's version). The
text of a box changes, in any language, only with a new version — the clients
pin every version's 24 translations in tests. Additive: v0.34.0 clients send
nothing and stay valid.

`v0.34.0` adds the **elements sheet** to the card top-up (`AURAD-0023`
amendment 2026-11-12; BFF `AURAT-0213`, web `AURAT-0212`): `CardCheckoutUi`
gains `elements` — the client builds the sheet itself from the provider's
elements (wallet buttons, card step, the required currency selector) with the
same `{kind: 'embedded', clientSecret, publicKey}` answer. New refusal: `429`
`card_top_up_too_many_starts` with `Retry-After`, when one account starts too
many new attempts; a repeat of the same `paymentId` is never refused for it.
Additive: v0.33.0 clients never send `elements`.

`v0.33.0` adds the **embedded payment form** to the card top-up (`AURAD-0023`
amendment 2026-11-11; BFF `AURAT-0211`, web `AURAT-0212`): the start request
takes `ui: 'hosted' | 'embedded'` (default `hosted` — v0.32.0 clients are
unchanged), and `CardTopUpResponse` becomes a union on `kind` —
`{kind: 'redirect', redirectUrl}` or `{kind: 'embedded', clientSecret,
publicKey}`. A client in `embedded` mode still gets `redirect` when the person
has already paid and the payment awaits confirmation. The same `paymentId` with
another `ui` is `card_top_up_payment_conflict`. Additive for a v0.32.0 reader of
`redirectUrl`; a TypeScript consumer narrows on `kind`.

`v0.32.0` adds the **card top-up on the web** (`AURAD-0023`; BFF `AURAT-0207`, web
`AURAT-0208`): `POST /v1/wallet/top-ups/card` with `{paymentId, amountMinor,
returnPath}` answers `{redirectUrl}` — the payment provider's hosted page;
`GET /v1/wallet/top-ups/card/:paymentId` and `POST …/:paymentId/cancel` answer
`CardTopUpStatusResponse` (`pending` / `credited` / `declined` / `cancelled`,
the credit and the balance now). The amount rule is whole dollars from
`CARD_TOP_UP_MIN_USD` ($5) to `CARD_TOP_UP_MAX_USD` ($120); refusals are
`card_top_up_amount_invalid`, `card_top_up_return_path_invalid` and
`card_top_up_payment_conflict`. The provider is not named on the wire. The
credit comes only from the provider's word, never from the browser coming back
to `returnPath`. Additive only.

`v0.31.0` describes **chat translation** (`AURAF-0024`; research `AURAI-0012`,
contracts `AURAT-0195`). An advisor's `Message` may carry `translation` —
`pending`, `translated` (with the reply in the reader's language) or `failed`,
each with its `language`; `content` stays the English original. A translation
that lands later arrives as the WebSocket event `message.translated` (no push)
or, for a client that was away, through `HistoryQuery.translatedFrom` →
`HistoryResponse.translations`, the way `deletedFrom` catches up deletions.
`ProfileResponse.chat` (`ChatSettings`) holds the person's chat language —
written only by a message send's `?lang`, so a client without a language
choice leaves `?lang` off its sends — the translation switch and the consent
ticked before the first chat message (`CHAT_CONSENT_VERSION`); both are written
by `PATCH /v1/me/chat-settings` (`ChatSettingsPatchRequest`, refusal
`chat_consent_required`), which answers with `ProfileResponse`. Every new
response field is optional — absent means the server does not do it yet — and
an unknown translation status drops the translation, never the message.
Additive only.

`v0.30.0` translates **the season's texts and the campaign's sale name**
(`AURAF-0023`; BFF `AURAT-0189`). `GET /v1/app-config` is now the same for
everyone who asks in the same language — cache it per language.
`AppConfigSeason.copy` arrives in the request language when the server has the
whole set translated, English otherwise, and `copyLanguage` says which;
`AppConfigDiscount.label` and `SessionPriceDiscount.label` likewise, with
`labelLanguage`. Both are plain strings, `en` by default, so a `v0.29` answer
still parses. `fillSeasonCopy` takes `amount` — the credit already written in
the text's language — over `amountMinor`; `SEASON_COPY_TRANSLATED_LIMITS` is
what a translation is held to (the discount line up to 40). `AppConfigPromo.headline` is the
operator's own English text. The JSDoc of `Advisor.tagline` / `bio` /
`greeting` now says they arrive in the request language (`AURAT-0184`).
Additive only.

`v0.29.0` translates **the advisor's labels** (`AURAF-0023`; BFF `AURAT-0173`).
`Advisor.role` and `Advisor.specialties` arrive in the request language
(`lang`), English by default — display text, no longer something to search for
English words in. `Advisor.topics` — the categories an advisor's specialties
read on (`AdvisorCategory[]`, no language, `[]` by default so a `v0.28` answer
still parses) — is what a client matches on instead. `TarotCard.name`'s JSDoc
now says it arrives in the request language too (`AURAT-0171`). Additive only.

`v0.28.0` adds **the language on the wire** (`AURAF-0023`; BFF `AURAT-0168`,
app `AURAT-0169`, web `AURAT-0170`, tarot deck `AURAT-0171`). `LANGUAGES` — the
24 codes both clients ship (en + the other 23 official EU languages), with
`isLanguage` (exact match, no normalisation) and `SOURCE_LANGUAGE` (`en`). A
client states its language as `?lang=` (`LANGUAGE_QUERY_PARAM`) on JSON requests
and uploads — not on picture or attachment addresses, not on the socket; an
unknown or switched-off value is answered in English, never a `400`.
`Message.marker` — on a `system` message that is a session marker,
`session_started` / `session_finished` (`MESSAGE_MARKERS`), a plain string so a
later marker does not break parsing; it wins over the English `content`, which
stays for older clients. `AppConfigResponse.disabledLanguages` — the operator's
switch for a translation that shipped wrong (`AppConfigDisabledLanguages`, plain
strings, `[]` by default so a `v0.27` answer still parses). Additive only.

`v0.27.0` adds **seasonal campaigns** (`AURAF-0022`; BFF `AURAT-0147`, app
`AURAT-0148`, web `AURAT-0149`, design `AURAT-0150` / `SEASONAL.md`).
`GET /v1/app-config` — public, no token, `ETag`/`304`, one minute of cache —
returns `AppConfigResponse` `{season, promo, discount}`, each `null` or what is
in effect now with its own `endsAt`. A season is a full **palette of 17 tokens**
(`SeasonPalette`, `#RRGGBB`), two pictures (`art.hero`, `art.ticket`, absolute
URLs never overwritten in place), **nine texts** (`SeasonCopy`: hero title, body
with and without a code, button, the code ticket's and the discount ticket's
lines) and an effect. Texts arrive with placeholders unfilled — `{code}` and
`{amount}` from `promo` (`code`, `amountMinor`), `{pct}` from `discount` — and
`fillSeasonCopy` / `formatSeasonAmount` fill them the way the server measured
them against `SEASON_COPY_LIMITS`; `SEASON_COPY_PLACEHOLDERS` says which a text
may use (only those that always have a value where it shows). `preset` and
`effect` are plain strings so a value a released client does not know cannot
break the parse; an unknown preset is drawn from its palette, an unknown effect
is no effect. `promo` and `discount` are `null` while billing is off;
`discount` is display only. `season-contrast` holds the rule a palette passes
before the backoffice lets it go live — WCAG ratios for pairs P1–P18 of the
brief and P19–P20 (ink and teal-ink on the ticket body) (text ≥ 4.5, the button
edge ≥ 3, `#FFFFFF@0.70` composited over its ground) — so the
clients can re-check with the same code. Whitelist, pairs, keys and limits
change only through a new minor version. `SessionPricing.blocks[].discount`
(optional, `{kind, pct, label}` or `null`; `kind` a string, known values in
`SESSION_DISCOUNT_KINDS`) says whose discount `creditMinor` is: the server
takes the bigger of the first-session offer and a campaign, never both, a tie
going to the campaign. `BookSessionRequest.expectedCostMinor` (optional) is the
price the client showed; if the booking's own price is above it, nothing is
charged and the answer is 409 with `code` `SESSION_PRICE_CHANGED`
(`session_price_changed`) — a lower one is charged since `v0.42.0`. Additive only.

`v0.26.0` documents **public promo codes** (`AURAF-0022`; BFF `AURAT-0146`):
one code an operator names for a campaign (`WINTER5`), redeemed once by every
account, on the same route with the same shapes. No schema changes — clients
built against `v0.25.0` handle public codes as they are: the server reads any
4–20 letters and digits, entering a public code again is a `200` with
`replayed: true`, and `promo_code_already_used` / `promo_code_campaign_used`
are never sent for one. Documentation only.

`v0.25.0` adds **promo codes** (`AURAF-0021`; BFF `AURAT-0143`, app `AURAT-0144`,
web `AURAT-0145`): `POST /v1/wallet/promo-codes/redeem` with `{code}` — the code
as typed, normalised by the server, and only ever in the body because URLs are
logged. `200` `RedeemPromoCodeResponse` `{entryId, balanceMinor, currency,
creditedMinor, replayed}` — the Play response's shape; `replayed: true` is this
account redeeming its own code again, never a second credit. Refusals are `409`
with a `PromoCodeRefusalCode`, except `promo_code_too_many_attempts`, which is
`429` with `Retry-After`. No amount on the wire: the credit is the batch's.
Additive only.

`v0.24.0` adds the **question to the advisor** (`AURAF-0020-028`; BFF
`AURAT-0122`, web `AURAT-0121`): `BookSessionRequest.question` — optional, at
most 250 characters after trimming, empty or whitespace-only meaning no
question — travels with the booking to the desk, and `Session.question` returns
it (`string | null`). `question` is optional on the wire and always
`string | null` after parsing — a server that predates this version still
satisfies the schema. A replayed booking keeps the original question. Additive
only.

`v0.23.0` adds **one session by id** (`AURAF-0020`; BFF `AURAT-0111`, web
`AURAT-0110`): `SessionResponse` `{session}` for `GET /v1/sessions/:sessionId` —
someone else's session and a missing one are the same 404. It also writes down
the replay rule of `AURAT-0109`: a repeated booking key answers with the
original session before the request is checked, body not compared; a repeated
extend key does the same, but other `minutes` under it is 409. The comment on
`EnsureConversationResponse` now names the real verb, `PUT`. Additive only.

`v0.22.0` adds **message deletion** (`AURAF-0018`; app half `AURAT-0097`, BFF
half `AURAT-0098`): when the desk deletes a message of either side, the BFF
emits the WebSocket event `message.deleted` `{advisorId, messageId}` and stops
returning the message from history. Deletions missed off the socket are caught
up through `HistoryQuery.deletedFrom` (a message id) → `HistoryResponse.deletedIds`
(ids of deleted messages at or after it, `[]` by default). `Message` and
`MessagePushData` are unchanged. Additive only.

`v0.21.0` adds the **first-session offer** (`AURAF-0017`; app half `AURAT-0093`,
BFF half `AURAT-0094`): `WalletResponse.firstSessionOffer` — `{active, pct}`,
optional — tells the app before booking whether the user's first paid session
is discounted. The discount itself travels where the flat $5 credit did,
`SessionPricing.blocks[].creditMinor`, now documented as `subtotal − cost`.
Additive only.

`v0.20.0` adds the **StoreKit top-up rail** (`AURAD-0017`; app half `AURAT-0081`,
BFF half `AURAT-0082`): `POST /v1/wallet/top-ups/apple` with
`{transactionId, productId}` — the Play claim with Apple's id in place of
Google's token. No JWS on the wire: the BFF asks the App Store Server API by id
rather than trusting a signature the app hands it. The response is the Play
response under its own name. Additive only.

`v0.19.0` adds **account deletion** (`AURAT-0042`, BFF half in `aura-bff-manor`):
`DELETE /v1/me` answers `204` — and `204` again on a repeat — or `409` with
`account_has_live_sessions` while a paid session is booked or running. There is
no request or response body, so the release is two names: the refusal code, and
`ACCOUNT_DELETED`, the `ApiError.code` every other route answers `401` with (and
the WebSocket close reason) while a device still holds a token for the deleted
identity. The distinction from a plain `401` is the point: an expired token is
refreshed and retried, a deleted account is signed out. Additive only.

`v0.16.0` adds the **user profile** (`AURAF-0015`, BFF half `AURAT-0063`, app
half `AURAT-0062`): `GET /v1/me` and `PATCH /v1/me` carrying `displayName`,
`email`, `birthDate` and `marketingOptIn` beside the read-only `phoneE164`.
Until now the app had nowhere to put a name — it showed a compiled-in `'Vasya'`
— and the birth-date write from the horoscope sheet answered `404`.

Three shapes here are worth reading before they are "tidied up":

- **The read is looser than the write.** `ProfileResponse` holds plain nullable
  strings; only `ProfilePatchRequest` applies `Email` and `BirthDate`. A value
  stored before a rule tightened must not be able to fail the read and take the
  rest of the profile with it.
- **`""` erases the email, exactly like `null`.** That is what a cleared text
  field sends, and refusing it would make "delete my email" a `400`.
- **`phoneE164` is declared in the patch only to be refused by name.**
  `.strict()` alone would call it an unrecognized key, when the real answer is
  that the number comes from the verified sign-in token.

`birthDate` is a calendar day (`YYYY-MM-DD`, a day that exists, not before
1900) and deliberately carries **no** future bound: which "today" applies
depends on whether the device's clock or the server's is asked, and the two
differ by up to a day. Each side adds its own. Additive only.

`v0.15.0` adds **advisor reviews** (`AURAF-0014`, BFF half `AURAT-0058`, app
half `AURAT-0059`): `AdvisorReview` and `Advisor.reviews`, so the quotes on the
profile stop being two strings compiled into the app and shown for every
persona. `reviews` is optional on the wire and always an array after parsing —
a server that predates this version still satisfies the schema, and no reviews
means the app draws no reviews section.

The same release changes what `ratingTenths` and `reviewsCount` **mean**,
without changing their shape: they are now aggregates over `reviews` rather
than owner-set display figures. The reason is arithmetic, not tidiness — five
reviews of whole stars can only average to 4.0, 4.2, 4.4, 4.6, 4.8 or 5.0, so a
hand-set "4.9 (5)" is impossible and checkable in the head by anyone looking at
the screen. Additive.

`v0.14.0` adds the **paid session invitation** (`AURAF-0013`, BFF half
`AURAT-0054`, app half `AURAT-0055`): `Message.sessionInvite`, an optional
**empty object** whose presence says this message invited the reader into a paid
private session. It carries no duration and no price — the booking sheet the
button opens names both, and a price typed by a chatter is a price that can be
mistyped. An object rather than a boolean so `minutes` can be added additively
if the duration decision is ever revisited. Additive only.

`v0.12.0` adds the **daily tarot card** (`AURAD-0012`, BFF half `AURAT-0049`):
the deck of 78 cards and the day's draw move to the server, replacing the seven
cards the app had compiled in. The client sends its IANA zone and nothing else
about time — the server reads its own clock in that zone, records the draw
against `(user, localDate)`, and avoids cards that fell for the same user in the
last two weeks. `imageUrl` arrives composed, as `Advisor.avatarUrl` does.
Additive only.

`v0.7.0` adds the **Google Play top-up rail** (`AURAD-0010`, app half
`AURAT-0026`, BFF half `AURAT-0027`): `POST /v1/wallet/top-ups/google` takes a
Play purchase token and credits the wallet only after the BFF has verified it
with Google. The request carries **no amount** — the credit comes from the
BFF's own tier table keyed by `productId`, because a client that names its own
credit is a client that mints balance. Additive only.

`v0.4.0` adds the **advisor catalog** (`AURAT-0013`): the BFF now serves
personas from Postgres at `GET /v1/advisors`, replacing the hardcoded
`ADVISORS` array the app shipped while there was no backend for them. Additive
only — no existing shape changed.

## Consuming it (git dependency — no registry publish)

Add to `aura-bff` / `aura-app` `package.json`, pinned to a tag or commit:

```jsonc
{
  "dependencies": {
    "@aura/contracts": "git+ssh://git@github.com/RomSribn/aura-contracts.git#v0.4.0"
  }
}
```

On install, npm runs the `prepare` script (builds `dist/` with tsup), so consumers
get compiled ESM + CJS + `.d.ts` without a registry.

```ts
import { Message, SendMessageRequest, type Session } from '@aura/contracts';

const parsed = SendMessageRequest.parse(body); // validate at the edge
```

## zod version

`zod` is a **peerDependency** (`^3.23.0`) so the consumer's single zod instance is
used. **Keep the zod major aligned** across `aura-app`, `aura-bff`, and this
package — schemas from different zod majors do not interoperate. (If the app moves
to zod 4, bump the peer range here in lockstep.)

## Develop

```bash
npm install
npm run build      # tsup -> dist (esm + cjs + dts)
npm run typecheck
```

## Versioning

SemVer via git tags (`v0.1.0`, …). A breaking shape change = major bump; consumers
pin a tag and upgrade deliberately. Branch: `main`.

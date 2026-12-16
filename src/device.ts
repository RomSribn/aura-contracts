import { z } from 'zod';

/**
 * FCM device registration (AURAF-0007-002: push when the app is
 * backgrounded). The token travels as the path param of
 * `PUT/DELETE /v1/devices/:token`; registration is an idempotent upsert
 * bound to the authenticated user.
 */
export const DeviceToken = z.string().min(1).max(512);
export type DeviceToken = z.infer<typeof DeviceToken>;

/**
 * The platform a device token was registered from (`RegisterDeviceRequest`).
 * `web` (AURAT-0290) is a browser's ordinary FCM token, from the same Firebase
 * project — the web client's `firebase/messaging` `getToken` with its VAPID key.
 *
 * What each platform is sent — all of it data-only on the web, where the
 * site's service worker draws the notification and leads its tap by the data:
 *
 * | Push | android | ios | web |
 * |---|---|---|---|
 * | A advisor's reply — `MessagePushData` | ✓ | ✓ | ✓ |
 * | B written by a person, service — `AnnouncementPushData` with a `notification`; on the web `AnnouncementWebPushData` | ✓ | ✓ | ✓ |
 * | B written by a person, offer — the same | ✓ | — (App Store 4.5.4) | ✓ |
 * | C silent wallet ping — `WalletChangedPushData` | ✓ | — | — (a browser shows every push) |
 * | D session ends soon — `SessionEndingPushData` | ✓ | — (a local alert) | ✓ |
 *
 * A web push is sent with `Urgency: high`; D lives no longer than the session.
 */
export const DevicePlatform = z.enum(['ios', 'android', 'web']);
export type DevicePlatform = z.infer<typeof DevicePlatform>;

export const RegisterDeviceRequest = z.object({
  platform: DevicePlatform.optional(),
});
export type RegisterDeviceRequest = z.infer<typeof RegisterDeviceRequest>;

/**
 * The header the app names its platform in, on every request to the BFF
 * (AURAT-0241). The web sends none — the BFF knows the web client by its
 * `Origin` — so the header carries only the app's two values.
 *
 * A fact for support and analytics, nothing more: any client can send it, and
 * the BFF decides nothing about access, money or consent by it.
 */
export const APP_PLATFORM_HEADER = 'X-Aura-Platform';

/**
 * The header's values — React Native's `Platform.OS`, as it is. Not
 * `DevicePlatform`: the web registers a token but sends no header.
 */
export const AppPlatform = z.enum(['android', 'ios']);
export type AppPlatform = z.infer<typeof AppPlatform>;

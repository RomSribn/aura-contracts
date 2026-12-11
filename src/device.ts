import { z } from 'zod';

/**
 * FCM device registration (AURAF-0007-002: push when the app is
 * backgrounded). The token travels as the path param of
 * `PUT/DELETE /v1/devices/:token`; registration is an idempotent upsert
 * bound to the authenticated user.
 */
export const DeviceToken = z.string().min(1).max(512);
export type DeviceToken = z.infer<typeof DeviceToken>;

export const RegisterDeviceRequest = z.object({
  platform: z.enum(['ios', 'android']).optional(),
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

/** The header's values — React Native's `Platform.OS`, as it is. */
export const AppPlatform = z.enum(['android', 'ios']);
export type AppPlatform = z.infer<typeof AppPlatform>;

/** Where the gateway is, for both the WebSocket and the tap screens' fetches.
 *
 * Three cases, in order:
 *   - EXPO_PUBLIC_GATEWAY_URL is set: a phone build, or a web build hosted
 *     somewhere other than the gateway.
 *   - a browser with no env var: the page was served BY the gateway, so its
 *     own origin is the answer. Same origin means no CORS and one URL to
 *     hand out.
 *   - neither: a dev machine, with the port reverse-tunnelled over USB
 *     (adb reverse tcp:8000 tcp:8000).
 */
const origin =
  typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin.replace(/^http/, 'ws')
    : null;

export const GATEWAY_WS =
  process.env.EXPO_PUBLIC_GATEWAY_URL ?? origin ?? 'ws://localhost:8000';

/** The same host for plain requests: ws -> http, wss -> https. */
export const GATEWAY_HTTP = GATEWAY_WS.replace(/^ws/, 'http');

/** True only when the gateway is a local dev process, which is the one place
 *  bundled sample data may stand in for a real answer. */
export const IS_LOCAL =
  GATEWAY_HTTP.includes('localhost') || GATEWAY_HTTP.includes('127.0.0.1');

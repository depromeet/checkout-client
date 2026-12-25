/**
 * 이 빌드의 번들 ID · 앱 주소 규칙(스킴) — 빌드 종류(`EXPO_PUBLIC_APP_VARIANT`)마다 다르다. 정하는 곳은 `app.config.ts` 이고,
 * 앱 코드는 키체인 묶음(App Group)과 공유 시트의 [앱 열기] 주소를 만들려고 같은 표를 가진다. 두 표가 같은지는 `app.config.test.ts` 가 본다.
 * 스킴이 같으면 두 앱을 같이 깔았을 때 공유 시트의 [앱 열기]가 다른 쪽 앱으로 갈 수 있다(iOS 는 어느 앱이 열릴지 정해져 있지 않다).
 */
const APP_IDENTITIES = {
  production: { bundleId: 'dev.checkout.app', scheme: 'checkoutapp' },
  dev: { bundleId: 'dev.checkout.app.dev', scheme: 'checkoutapp-dev' },
} as const;

/** 비어 있으면 운영 앱 — `app.config.ts` 와 같다. 모르는 값은 빌드 때 `app.config.ts` 가 먼저 막는다 */
export function toAppIdentity(variant: string | undefined) {
  if (variant === 'dev') return APP_IDENTITIES.dev;
  if (variant === undefined || variant === '' || variant === 'production') {
    return APP_IDENTITIES.production;
  }
  throw new Error(
    `EXPO_PUBLIC_APP_VARIANT 는 production · dev 중 하나여야 합니다 — 받은 값: ${variant}`,
  );
}

/** Expo 는 `process.env.EXPO_PUBLIC_…` 을 글자 그대로 쓴 곳만 값으로 바꿔 넣는다 */
const APP_IDENTITY = toAppIdentity(process.env.EXPO_PUBLIC_APP_VARIANT);

export const APP_BUNDLE_ID = APP_IDENTITY.bundleId;
export const APP_SCHEME = APP_IDENTITY.scheme;

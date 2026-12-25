/**
 * 이 빌드의 번들 ID — 빌드 종류(`EXPO_PUBLIC_APP_VARIANT`)마다 다르다. 이름 · 번들 ID 를 정하는 곳은 `app.config.ts` 이고,
 * 앱 코드는 키체인 묶음(App Group)을 찾으려고 같은 표를 가진다. 두 표가 같은지는 `app-variant.test.ts` 가 본다.
 */
const BUNDLE_IDS = {
  production: 'dev.checkout.app',
  dev: 'dev.checkout.app.dev',
} as const;

/** 비어 있으면 운영 앱 — `app.config.ts` 와 같다. 모르는 값은 빌드 때 `app.config.ts` 가 먼저 막는다 */
export function toBundleId(variant: string | undefined): string {
  if (variant === 'dev') return BUNDLE_IDS.dev;
  if (variant === undefined || variant === '' || variant === 'production') {
    return BUNDLE_IDS.production;
  }
  throw new Error(
    `EXPO_PUBLIC_APP_VARIANT 는 production · dev 중 하나여야 합니다 — 받은 값: ${variant}`,
  );
}

/** Expo 는 `process.env.EXPO_PUBLIC_…` 을 글자 그대로 쓴 곳만 값으로 바꿔 넣는다 */
export const APP_BUNDLE_ID = toBundleId(process.env.EXPO_PUBLIC_APP_VARIANT);

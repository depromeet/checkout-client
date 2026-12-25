import type { ConfigContext, ExpoConfig } from 'expo/config';

// app.json 이 기본 설정이다. 여기서는 빌드 종류에 따라 갈리는 값만 덮는다 — 앱 이름 · iOS 번들 ID · 안드로이드 패키지 · 앱 주소 규칙(스킴).
// dev 환경을 보는 앱은 운영 앱과 번들 ID · 이름이 달라 한 기기에 같이 깔린다. 빌드마다 `EXPO_PUBLIC_APP_VARIANT` 로 고른다(`eas.json` · `.env.example`).
// 스킴도 나눈다 — 같으면 두 앱을 같이 깔았을 때 공유 시트의 [앱 열기]가 다른 쪽 앱으로 갈 수 있다.
//
// 번들 ID 에서 나오는 값은 여기서 한 번만 계산한다(M-06). App Group(`group.<번들 ID>`)은 `ios.infoPlist.AppGroup` 에 넣어
// expo-share-extension 이 앱 · 공유 확장의 권한 파일에 이 값을 그대로 쓰게 하고, `extra.appGroup` 으로 앱 코드에 넘긴다.
// 앱 코드는 `Constants.expoConfig` 로 읽는다(`src/lib/app-variant.ts`) — 같은 값을 글자로 다시 적지 않는다.
const APP_VARIANTS = {
  production: {
    name: 'CheckOut',
    bundleId: 'dev.checkout.app',
    scheme: 'checkoutapp',
  },
  dev: {
    name: 'CheckOut Dev',
    bundleId: 'dev.checkout.app.dev',
    scheme: 'checkoutapp-dev',
  },
} as const;

/** 비어 있으면 운영 앱이다 — 값을 넣기 전의 빌드 · 도구가 그대로 운영 번들 ID 를 쓴다. 모르는 값이면 빌드를 멈춘다 */
function readVariant(): keyof typeof APP_VARIANTS {
  const value = process.env.EXPO_PUBLIC_APP_VARIANT;
  if (value === undefined || value === '') return 'production';
  if (value !== 'production' && value !== 'dev') {
    throw new Error(
      `EXPO_PUBLIC_APP_VARIANT 는 production · dev 중 하나여야 합니다 — 받은 값: ${value}`,
    );
  }
  return value;
}

export default function appConfig({ config }: ConfigContext): ExpoConfig {
  const { slug } = config;
  if (slug === undefined) {
    throw new Error('app.json 의 expo.slug 가 비어 있습니다.');
  }
  const { name, bundleId, scheme } = APP_VARIANTS[readVariant()];
  const appGroup = `group.${bundleId}`;
  const ios = config.ios ?? {};
  return {
    ...config,
    slug,
    name,
    scheme,
    ios: {
      ...ios,
      bundleIdentifier: bundleId,
      infoPlist: { ...ios.infoPlist, AppGroup: appGroup },
    },
    android: { ...config.android, package: bundleId },
    extra: { ...config.extra, appGroup },
  };
}

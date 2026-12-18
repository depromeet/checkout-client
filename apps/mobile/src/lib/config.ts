import Constants from 'expo-constants';

import { toAppUserAgent } from '@checkout/shared';

/**
 * 셸이 여는 웹 주소 — 빌드마다 `EXPO_PUBLIC_WEB_URL` 로 정한다(`.env.example`).
 * `EXPO_PUBLIC_` 값은 번들에 그대로 들어가므로 비밀이 아니어야 한다. Expo 는 `process.env.EXPO_PUBLIC_…` 을
 * 글자 그대로 쓴 곳만 값으로 바꿔 넣어, 구조 분해 · 변수 키로 읽지 않는다.
 * 비어 있으면 앱을 띄우지 않는다 — 다른 환경(운영 앱이 dev 웹 등)을 조용히 여는 것보다 낫다.
 */
function readWebUrl(): URL {
  const value = process.env.EXPO_PUBLIC_WEB_URL;
  if (value === undefined || value === '') {
    throw new Error(
      'EXPO_PUBLIC_WEB_URL 이 비어 있습니다 — apps/mobile/.env.example 을 복사해 .env.local 을 만드세요.',
    );
  }
  return new URL(value);
}

export const WEB_URL = readWebUrl();

/**
 * 웹뷰 사용자 에이전트 끝에 덧붙이는 앱 표시 — `CheckOutApp/<app.json 의 expo.version>` (결정 기록 0021).
 * 웹은 이것으로 앱 안인지 · 몇 버전 앱인지 안다. 버전이 비면 앱을 띄우지 않는다 — 웹이 옛 앱을 가려낼 수 없게 된다.
 */
function readAppUserAgent(): string {
  const config = Constants.expoConfig;
  if (config === null || config.version === undefined) {
    throw new Error('app.json 의 expo.version 이 비어 있습니다.');
  }
  return toAppUserAgent(config.version);
}

export const APP_USER_AGENT = readAppUserAgent();

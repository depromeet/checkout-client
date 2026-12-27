import Constants from 'expo-constants';
import { z } from 'zod';

/**
 * 이 빌드의 App Group · 앱 주소 규칙(스킴) — 빌드 종류(`EXPO_PUBLIC_APP_VARIANT`)마다 다르다. 정하는 곳은 `app.config.ts` 한 곳이고(M-06),
 * 앱 코드는 그 결과를 `Constants.expoConfig` 로 읽는다. App Group 은 앱 세션의 키체인 묶음에, 스킴은 공유 시트의 [앱 열기] 주소에 쓴다.
 * 공유 확장에서도 같은 값이 읽힌다 — 확장 타깃도 expo-constants 를 넣고, 빌드 때 만든 `EXConstants.bundle` 의 app.config 를 읽는다.
 * 스킴이 같으면 두 앱을 같이 깔았을 때 공유 시트의 [앱 열기]가 다른 쪽 앱으로 갈 수 있다(iOS 는 어느 앱이 열릴지 정해져 있지 않다).
 */
const appIdentitySchema = z.object({
  scheme: z.string().min(1),
  extra: z.object({ appGroup: z.string().min(1) }),
});

/** 읽지 못하면 앱을 띄우지 않는다 — 다른 키체인 묶음을 조용히 보면 오류 없이 앱을 열라는 안내만 나온다 */
function readAppIdentity() {
  const result = appIdentitySchema.safeParse(Constants.expoConfig);
  if (!result.success) {
    throw new Error(
      'app.config.ts 의 scheme · extra.appGroup 을 읽지 못했습니다.',
    );
  }
  return result.data;
}

const APP_IDENTITY = readAppIdentity();

export const APP_GROUP = APP_IDENTITY.extra.appGroup;
export const APP_SCHEME = APP_IDENTITY.scheme;

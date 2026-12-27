// 앱 시험(node 환경)의 공통 준비 — vitest.config.ts 의 setupFiles.
import { readFileSync } from 'node:fs';

import { vi } from 'vitest';
import { z } from 'zod';

/** app.json 의 `expo` — app.config.ts 에 넣을 기본 설정 */
export function readAppJson() {
  return z
    .object({ expo: z.looseObject({ slug: z.string() }) })
    .parse(
      JSON.parse(readFileSync(new URL('app.json', import.meta.url), 'utf8')),
    ).expo;
}

// expo-constants 는 네이티브 모듈이라 node 에서 못 읽는다. 빌드 때 앱 · 공유 확장에 들어가는 값과 같게,
// app.json 을 app.config.ts 에 넣은 결과를 `expoConfig` 로 준다(빌드 종류는 시험 환경 값, 비면 운영 앱).
vi.mock('expo-constants', async () => {
  const { default: appConfig } = await import('./app.config');
  return {
    default: {
      expoConfig: appConfig({
        config: readAppJson(),
        projectRoot: '',
        staticConfigPath: null,
        packageJsonPath: null,
      }),
    },
  };
});

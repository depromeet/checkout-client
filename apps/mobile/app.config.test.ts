// 잡으려는 실패:
// - app.config.ts 와 앱 코드(src/lib/app-variant.ts)의 번들 ID 표가 어긋나, 앱 · 공유 확장은 한 App Group 에 붙었는데
//   앱 세션은 다른 키체인 묶음을 본다(오류 없이 로그인 안내만 나온다)
// - 스킴 표가 어긋나 공유 시트의 [앱 열기] 주소를 앱이 받지 못하거나, dev · 운영 앱이 같은 스킴을 써 다른 쪽 앱이 열린다
import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import appConfig from './app.config';
import { toAppIdentity } from './src/lib/app-variant';

const { expo } = z
  .object({ expo: z.looseObject({ slug: z.string() }) })
  .parse(
    JSON.parse(readFileSync(new URL('app.json', import.meta.url), 'utf8')),
  );

function configFor(variant: string) {
  vi.stubEnv('EXPO_PUBLIC_APP_VARIANT', variant);
  return appConfig({
    config: expo,
    projectRoot: '',
    staticConfigPath: null,
    packageJsonPath: null,
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe.each(['', 'production', 'dev'])('빌드 종류 "%s"', (variant) => {
  it('iOS 번들 ID · 안드로이드 패키지 · 스킴이 앱 코드의 값과 같다', () => {
    const config = configFor(variant);
    const { bundleId, scheme } = toAppIdentity(variant);
    expect(config.scheme).toBe(scheme);
    expect(config.ios).toMatchObject({ bundleIdentifier: bundleId });
    expect(config.android).toMatchObject({ package: bundleId });
  });
});

it('dev 앱은 운영 앱과 번들 ID · 이름 · 스킴이 다르다', () => {
  const production = configFor('production');
  const dev = configFor('dev');
  expect(dev.ios).not.toEqual(production.ios);
  expect(dev.name).not.toBe(production.name);
  expect(dev.scheme).not.toEqual(production.scheme);
});

it('모르는 빌드 종류면 설정도 앱 코드도 멈춘다', () => {
  expect(() => configFor('qa')).toThrow('EXPO_PUBLIC_APP_VARIANT');
  expect(() => toAppIdentity('qa')).toThrow('EXPO_PUBLIC_APP_VARIANT');
});

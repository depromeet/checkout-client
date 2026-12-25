// 잡으려는 실패: app.config.ts 와 앱 코드(src/lib/app-variant.ts)의 번들 ID 표가 어긋나,
// 앱 · 공유 확장은 한 App Group 에 붙었는데 앱 세션은 다른 키체인 묶음을 본다(오류 없이 로그인 안내만 나온다).
import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import appConfig from './app.config';
import { toBundleId } from './src/lib/app-variant';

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
  it('iOS 번들 ID · 안드로이드 패키지가 앱 코드의 번들 ID 와 같다', () => {
    const config = configFor(variant);
    expect(config.ios).toMatchObject({ bundleIdentifier: toBundleId(variant) });
    expect(config.android).toMatchObject({ package: toBundleId(variant) });
  });
});

it('dev 앱은 운영 앱과 번들 ID · 이름이 다르다', () => {
  const production = configFor('production');
  const dev = configFor('dev');
  expect(dev.ios).not.toEqual(production.ios);
  expect(dev.name).not.toBe(production.name);
});

it('모르는 빌드 종류면 설정도 앱 코드도 멈춘다', () => {
  expect(() => configFor('qa')).toThrow('EXPO_PUBLIC_APP_VARIANT');
  expect(() => toBundleId('qa')).toThrow('EXPO_PUBLIC_APP_VARIANT');
});

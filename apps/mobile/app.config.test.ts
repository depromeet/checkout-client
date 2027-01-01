// 잡으려는 실패:
// - 앱 · 공유 확장의 권한 파일에 달린 App Group 과 앱 코드가 받는 App Group 이 어긋나, 앱 세션이 다른 키체인 묶음을 본다
//   (오류 없이 앱을 열라는 안내만 나온다)
// - dev · 운영 앱이 같은 번들 ID · 스킴을 써 한 기기에서 서로 덮어쓰거나, 공유 시트의 [앱 열기]가 다른 쪽 앱으로 간다
// - iOS 카메라 권한 문구가 빠져, 이미지를 고르다 "사진 찍기"를 누르면 앱이 꺼진다(#479)
import { getAppGroup } from 'expo-share-extension/plugin/build';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import appConfig from './app.config';
import { readAppJson } from './vitest.setup';

/** 시험이 보는 값만 — 빠지면 여기서 실패한다 */
const variantConfigSchema = z.object({
  name: z.string(),
  scheme: z.string(),
  ios: z.object({ bundleIdentifier: z.string() }),
  android: z.object({ package: z.string() }),
  extra: z.object({ appGroup: z.string() }),
});

const cameraTextSchema = z.object({
  ios: z.object({
    infoPlist: z.object({ NSCameraUsageDescription: z.string().trim().min(1) }),
  }),
});

function configFor(variant: string) {
  vi.stubEnv('EXPO_PUBLIC_APP_VARIANT', variant);
  return appConfig({
    config: readAppJson(),
    projectRoot: '',
    staticConfigPath: null,
    packageJsonPath: null,
  });
}

function valuesFor(variant: string) {
  return variantConfigSchema.parse(configFor(variant));
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe.each(['', 'production', 'dev'])('빌드 종류 "%s"', (variant) => {
  it('앱 코드가 받는 App Group 이 번들 ID 에서 나오고, 권한 파일에 달릴 값과 같다', () => {
    const { ios, extra } = valuesFor(variant);
    expect(extra.appGroup).toBe(`group.${ios.bundleIdentifier}`);
    expect(getAppGroup(configFor(variant))).toBe(extra.appGroup);
  });

  it('iOS 카메라 권한 창에 보일 문구가 있다', () => {
    expect(cameraTextSchema.safeParse(configFor(variant)).success).toBe(true);
  });

  it('iOS 번들 ID 와 안드로이드 패키지가 같다', () => {
    const { ios, android } = valuesFor(variant);
    expect(android.package).toBe(ios.bundleIdentifier);
  });
});

it('dev 앱은 운영 앱과 번들 ID · 이름 · 스킴이 다르다', () => {
  const production = valuesFor('production');
  const dev = valuesFor('dev');
  expect(dev.ios.bundleIdentifier).not.toBe(production.ios.bundleIdentifier);
  expect(dev.name).not.toBe(production.name);
  expect(dev.scheme).not.toBe(production.scheme);
});

it('모르는 빌드 종류면 설정을 만들지 않는다', () => {
  expect(() => configFor('qa')).toThrow('EXPO_PUBLIC_APP_VARIANT');
});

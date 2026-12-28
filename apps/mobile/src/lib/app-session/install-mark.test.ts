// 잡으려는 실패:
// - iOS 에서 앱을 지웠다 다시 깔았는데 표시가 있다고 봐서, 열기 전에 공유하면 예전 계정에 담긴다(#407)
// - 다른 빌드(dev · 운영)의 App Group 에 표시를 남겨 공유 시트가 멀쩡한 세션을 못 쓴다
// - App Group 저장소를 못 여는 빌드에서 조용히 넘어가, 왜 공유가 안 되는지 알 수 없다
// - 안드로이드에는 App Group 이 없는데 표시를 찾다가 세션을 못 쓴다
//
// 흉내 내는 것: 파일(네이티브 모듈이라 node 에서 못 부른다). 앱을 지우면 App Group 저장소도 지워지는 것은 시뮬레이터에서 확인한다.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  hasInstallMark,
  leaveInstallMark,
} from '@/lib/app-session/install-mark';
import { APP_GROUP } from '@/lib/app-variant';

const { platform, storage } = vi.hoisted(() => ({
  platform: { OS: 'ios' },
  storage: {
    containers: {} as Record<string, string>,
    files: new Set<string>(),
  },
}));

vi.mock('react-native', () => ({ Platform: platform }));
vi.mock('expo-file-system', () => ({
  Paths: {
    get appleSharedContainers() {
      return storage.containers;
    },
  },
  File: class {
    path: string;
    constructor(directory: string, name: string) {
      this.path = `${directory}/${name}`;
    }
    get exists() {
      return storage.files.has(this.path);
    }
    // 진짜 `create` 도 파일이 이미 있으면 던진다
    create() {
      if (this.exists) throw new Error('already exists');
      storage.files.add(this.path);
    }
  },
}));

beforeEach(() => {
  platform.OS = 'ios';
  storage.containers = { 'group.other': '/other', [APP_GROUP]: '/shared' };
  storage.files.clear();
});

describe('iOS', () => {
  it('표시를 남기기 전에는 없고, 남긴 뒤에는 있다', () => {
    expect(hasInstallMark()).toBe(false);
    leaveInstallMark();
    expect(hasInstallMark()).toBe(true);
  });

  it('이 빌드의 App Group 저장소에 남긴다', () => {
    leaveInstallMark();
    expect([...storage.files]).toEqual([
      expect.stringMatching(/^\/shared\/[^/]+$/),
    ]);
  });

  it('이미 있으면 그대로 둔다 — 재발급할 때마다 부른다', () => {
    leaveInstallMark();
    expect(leaveInstallMark).not.toThrow();
    expect(hasInstallMark()).toBe(true);
  });

  it('App Group 저장소를 못 열면 표시가 없는 것으로 보고, 남기려 하면 알린다', () => {
    storage.containers = {};
    expect(hasInstallMark()).toBe(false);
    expect(leaveInstallMark).toThrow(APP_GROUP);
  });
});

it('안드로이드는 앱을 지우면 세션도 지워져 표시를 쓰지 않는다', () => {
  platform.OS = 'android';
  storage.containers = {};
  leaveInstallMark();
  expect(hasInstallMark()).toBe(true);
  expect(storage.files.size).toBe(0);
});

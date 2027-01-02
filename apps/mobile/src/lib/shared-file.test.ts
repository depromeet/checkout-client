// 잡으려는 실패: 앞서 공유한 파일이 남아 새 파일 대신 읽히는 것, 구간을 잘못 읽는 것, 파일이 없을 때 셸이 오류로 멈춰 웹이 답을 못 받는 것,
// 오류에 든 파일 이름(대화방 이름)이 로그에 남는 것
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  deleteSharedFile,
  keepSharedFile,
  readSharedFilePart,
} from '@/lib/shared-file';

const { disk, platform } = vi.hoisted(() => ({
  disk: new Map<string, Uint8Array>(),
  platform: { OS: 'android' },
}));

vi.mock('react-native', () => ({ Platform: platform }));

// 경로 → 내용 한 장으로 흉내 낸 파일 시스템
vi.mock('expo-file-system', () => {
  const join = (parts: (string | { uri: string })[]) =>
    parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/');
  class File {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = join(parts);
    }
    private read() {
      const bytes = disk.get(this.uri);
      if (bytes === undefined) throw new Error(`없는 파일: ${this.uri}`);
      return bytes;
    }
    get size() {
      return this.read().length;
    }
    copy(to: File) {
      disk.set(to.uri, this.read());
      return Promise.resolve();
    }
  }
  class Directory {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = join(parts);
    }
    private paths() {
      return [...disk.keys()].filter((path) => path.startsWith(`${this.uri}/`));
    }
    get exists() {
      return this.paths().length > 0;
    }
    create() {
      return undefined;
    }
    list() {
      return this.paths().map((path) => new File(path));
    }
    delete() {
      this.paths().forEach((path) => disk.delete(path));
    }
  }
  return {
    File,
    Directory,
    Paths: {
      cache: new Directory('cache'),
      appleSharedContainers: {
        'group.dev.checkout.app': new Directory('group'),
      },
    },
  };
});

vi.mock('expo-file-system/legacy', () => ({
  readAsStringAsync: (
    uri: string,
    { position, length }: { position: number; length: number },
  ) => {
    const bytes = disk.get(uri);
    return bytes === undefined
      ? Promise.reject(new Error(`없는 파일: ${uri}`))
      : Promise.resolve(
          btoa(
            String.fromCharCode(...bytes.slice(position, position + length)),
          ),
        );
  },
}));

const bytesOf = (text: string) => new TextEncoder().encode(text);

beforeEach(() => {
  disk.clear();
  platform.OS = 'android';
});

describe('공유받은 파일', () => {
  it('안드로이드는 복사해 두고, 부탁받은 구간과 전체 크기를 준다', async () => {
    disk.set('content://chat', bytesOf('0123456789'));
    await keepSharedFile('content://chat');
    expect(await readSharedFilePart(3, 4)).toEqual({
      fileSize: 10,
      data: btoa('3456'),
    });
  });

  it('새로 공유받으면 앞서 받은 파일은 남지 않는다', async () => {
    disk.set('content://a', bytesOf('old'));
    disk.set('content://b', bytesOf('new'));
    await keepSharedFile('content://a');
    await keepSharedFile('content://b');
    expect(await readSharedFilePart(0, 3)).toEqual({
      fileSize: 3,
      data: btoa('new'),
    });
  });

  it('iOS 는 공유 확장이 App Group 에 둔 파일을 이름과 상관없이 읽는다', async () => {
    platform.OS = 'ios';
    disk.set('group/sharedData/대화방.zip', bytesOf('zip'));
    await keepSharedFile('file:///group/sharedData/대화방.zip');
    expect(await readSharedFilePart(0, 3)).toEqual({
      fileSize: 3,
      data: btoa('zip'),
    });
  });

  it('없거나 지운 파일은 null 이다', async () => {
    expect(await readSharedFilePart(0, 1)).toBeNull();
    disk.set('content://chat', bytesOf('a'));
    await keepSharedFile('content://chat');
    deleteSharedFile();
    expect(await readSharedFilePart(0, 1)).toBeNull();
  });
});

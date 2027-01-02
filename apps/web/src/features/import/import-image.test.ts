// @vitest-environment node
// 잡으려는 실패: 서버가 거절하는 크기로 줄이는 것, 작은 이미지를 키우는 것, 긴 캡처를 일반 이미지처럼 줄여 글자가 뭉개지는 것,
// 너무 긴 캡처를 올리는 것, 확장자만 바꾼 GIF 나 움직이는 WebP 를 받는 것, 줄여야 하는 사진의 원본을 그대로 올리는 것,
// 고른 파일을 두 번 읽어 Android 크롬에서 멀쩡한 사진을 담지 못하는 것, 촬영 위치가 든 사진을 알아보지 못하는 것,
// 지원하지 않는 형식과 깨진 파일을 섞어 틀린 안내를 띄우는 것, 기기가 못 읽은 한 장 때문에 여러 장을 모두 못 담는 것
// 실제 변환(캔버스 · HEIC)은 브라우저에서만 돌아 여기서 보지 않는다. jsdom 의 Blob 에는 arrayBuffer 가 없어 node 로 돌린다
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  canKeepFile,
  fitImageSize,
  hasExif,
  prepareImage,
} from '@/features/import/import-image';

describe('fitImageSize', () => {
  it.each([
    ['기준 안이면 그대로', [800, 600], [800, 600]],
    ['휴대폰 사진', [4032, 3024], [2212, 1659]],
    ['세로 사진', [3024, 4032], [1659, 2212]],
    ['한 변만 넘는 가로 이미지', [5152, 1000], [2576, 500]],
    ['긴 캡처는 가로 1,440 까지만 줄인다', [2000, 9000], [1440, 6480]],
    ['기준 안의 긴 캡처는 그대로', [1440, 8000], [1440, 8000]],
    ['세로가 딱 3배면 일반 이미지다', [1000, 3000], [859, 2576]],
  ])('%s', (_name, [width = 0, height = 0], [fitWidth, fitHeight]) => {
    expect(fitImageSize({ width, height })).toEqual({
      width: fitWidth,
      height: fitHeight,
    });
  });

  it('줄여도 세로가 8,000px 를 넘는 긴 캡처는 담을 수 없다', () => {
    expect(fitImageSize({ width: 1179, height: 10000 })).toBeNull();
    expect(fitImageSize({ width: 1440, height: 8001 })).toBeNull();
  });

  it('비율이 어떻든 서버 기준 안으로 줄인다', () => {
    // 서버 `ImageUpload.kt` 의 `fits()` 를 옮긴 것이다
    const isAccepted = (width: number, height: number) =>
      height > width * 3
        ? width <= 1440 && height <= 8000
        : width <= 2576 &&
          height <= 2576 &&
          Math.ceil(width / 28) * Math.ceil(height / 28) <= 4784;

    const rejected: string[] = [];
    for (let width = 1; width <= 9000; width += 97) {
      for (let height = 1; height <= 9000; height += 89) {
        const size = fitImageSize({ width, height });
        if (size !== null && !isAccepted(size.width, size.height))
          rejected.push(`${width}x${height}`);
      }
    }
    // 세로가 3배를 조금 넘는 긴 캡처 — 반올림하다 일반 이미지가 되기 쉽다
    for (let width = 1441; width <= 2600; width += 1) {
      const size = fitImageSize({ width, height: width * 3 + 1 });
      if (size === null || !isAccepted(size.width, size.height))
        rejected.push(`${width}x${width * 3 + 1}`);
    }
    expect(rejected).toEqual([]);
  });
});

describe('canKeepFile', () => {
  const small = { width: 800, height: 600 };

  it('기준에 맞는 JPG · PNG 만 원본을 그대로 올린다', () => {
    expect(canKeepFile('jpeg', small, small)).toBe(true);
    expect(canKeepFile('png', small, small)).toBe(true);
    expect(canKeepFile('webp', small, small)).toBe(false);
    expect(canKeepFile('heic', small, small)).toBe(false);
  });

  it('세로만 1px 줄어도 원본을 올리지 않는다', () => {
    const original = { width: 1000, height: 2577 };
    const fitted = { width: 1000, height: 2576 };
    expect(fitImageSize(original)).toEqual(fitted);
    expect(canKeepFile('jpeg', original, fitted)).toBe(false);
  });
});

describe('hasExif', () => {
  const JPEG_START = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, 0x10]);

  it('촬영 정보가 든 JPG 만 알아본다', async () => {
    expect(await hasExif(new Blob([JPEG_START, 'Exif\0\0MM']))).toBe(true);
    expect(await hasExif(new Blob([JPEG_START, 'JFIF\0']))).toBe(false);
  });
});

/** 고른 직후의 Android 크롬처럼 한 번만 읽히는 파일. 잘라 낸 조각을 읽어도 한 번으로 센다 */
class ReadOnceBlob extends Blob {
  private reads = { count: 0 };

  override async arrayBuffer() {
    this.reads.count += 1;
    if (this.reads.count > 1) throw new Error('NotReadableError');
    return super.arrayBuffer();
  }

  override slice(start?: number, end?: number, type?: string) {
    const part = new ReadOnceBlob([super.slice(start, end)], { type });
    part.reads = this.reads;
    return part;
  }
}

describe('prepareImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('한 번만 읽히는 파일도 담을 수 있다', async () => {
    // node 에는 이미지를 펼치는 함수가 없다. 브라우저처럼 파일을 읽는 것만 흉내 낸다
    vi.stubGlobal('createImageBitmap', async (blob: Blob) => {
      await blob.arrayBuffer();
      return { width: 800, height: 600, close: () => {} };
    });
    const content = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

    expect(await prepareImage(new ReadOnceBlob([content]))).toMatchObject({
      kind: 'ready',
      image: { size: content.length, type: 'image/jpeg' },
    });
  });

  it('기기가 읽지 못한 파일은 던지지 않고 그 이미지만 담을 수 없다고 알린다', async () => {
    const file = new File(['x'], 'a.jpg');
    file.arrayBuffer = () =>
      Promise.reject(new DOMException('', 'NotReadableError'));
    expect(await prepareImage(file)).toEqual({
      kind: 'rejected',
      reason: 'unreadable',
    });
  });

  it('이름이 JPG 여도 내용이 GIF 면 GIF 로 알린다', async () => {
    const file = new File(['GIF89a......'], 'photo.jpg', {
      type: 'image/jpeg',
    });
    expect(await prepareImage(file)).toEqual({
      kind: 'rejected',
      reason: 'gif',
    });
  });

  it('움직이는 WebP 만 GIF 처럼 막는다', async () => {
    // `VP8X` 뒤 길이 4바이트 다음이 표시 바이트다 — 0x02 움직임, 0x10 투명
    const webpWith = (flags: number) =>
      new Blob([
        'RIFF\0\0\0\0WEBPVP8X\n\0\0\0',
        new Uint8Array([flags, 0, 0, 0]),
      ]);
    const rejectedAsGif = { kind: 'rejected', reason: 'gif' };
    expect(await prepareImage(webpWith(0x12))).toEqual(rejectedAsGif);
    expect(await prepareImage(webpWith(0x10))).not.toEqual(rejectedAsGif);
  });

  it('받는 형식인데 열리지 않으면 깨진 파일로 알린다', async () => {
    const file = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], 'a.jpg');
    expect(await prepareImage(file)).toEqual({
      kind: 'rejected',
      reason: 'broken',
    });
  });

  it('받지 않는 형식이면 이름이 PNG 여도 지원하지 않는다고 알린다', async () => {
    const file = new File(['%PDF-1.7 ....'], 'photo.png', {
      type: 'image/png',
    });
    expect(await prepareImage(file)).toEqual({
      kind: 'rejected',
      reason: 'unsupported',
    });
  });
});

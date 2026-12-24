// @vitest-environment node
// 잡으려는 실패: 함께 든 사진까지 메모리에 올리는 것, 압축하지 않고 담긴 파일을 못 읽는 것,
// 상한을 사진까지 더해 재거나 여러 파일의 합으로 재지 않는 것, 잘린 zip 을 정상으로 읽는 것
// jsdom 의 Blob 에는 arrayBuffer 가 없어 node 로 돌린다
import { strFromU8, strToU8, type Zippable, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import { readZipFiles } from '@/features/bulk-import/zip';

/** 읽은 양을 재는 Blob — 통째로 읽으면 전체 크기가 더해진다 */
class MeteredBlob extends Blob {
  readBytes = 0;

  override slice(start?: number, end?: number) {
    const part = super.slice(start, end);
    this.readBytes += part.size;
    return part;
  }

  override arrayBuffer() {
    this.readBytes += this.size;
    return super.arrayBuffer();
  }
}

const PHOTO_BYTES = 1_000_000;
const photo = new Uint8Array(PHOTO_BYTES);

const zipOf = (files: Zippable) => new MeteredBlob([zipSync(files)]);

const readTexts = (file: Blob, maxBytes = 100) =>
  readZipFiles(file, { isWanted: (name) => name.endsWith('.txt'), maxBytes });

describe('readZipFiles', () => {
  it('고른 파일만 풀고 사진은 읽지 않는다', async () => {
    const file = zipOf({
      'photo.jpg': [photo, { level: 0 }],
      '대화.txt': strToU8('가나다'),
      'stored.txt': [strToU8('라마바'), { level: 0 }],
    });
    const result = await readTexts(file);

    expect(
      result.kind === 'files' && result.files.map((bytes) => strFromU8(bytes)),
    ).toEqual(['가나다', '라마바']);
    expect(file.readBytes).toBeLessThan(PHOTO_BYTES);
  });

  it('고른 파일을 푼 크기의 합으로 상한을 잰다', async () => {
    const file = zipOf({
      'photo.jpg': photo,
      'a.txt': strToU8('a'.repeat(60)),
      'b.txt': strToU8('b'.repeat(40)),
    });

    expect((await readTexts(file, 100)).kind).toBe('files');
    expect(await readTexts(file, 99)).toEqual({ kind: 'tooLarge' });
  });

  it('뒤가 잘린 zip 은 던진다', async () => {
    const file = zipOf({ 'a.txt': strToU8('a') });

    await expect(readTexts(file.slice(0, file.size - 10))).rejects.toThrow();
  });
});

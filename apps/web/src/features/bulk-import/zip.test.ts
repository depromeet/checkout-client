// @vitest-environment node
// 잡으려는 실패: 함께 든 사진까지 메모리에 올리는 것, 압축하지 않고 담긴 파일을 못 읽는 것,
// 상한을 사진까지 더해 재거나 여러 파일의 합으로 재지 않는 것, 잘린 zip 을 정상으로 읽는 것,
// 목록의 크기를 속인 zip 이 상한을 넘겨 읽히거나 뒤가 말없이 잘리는 것, 안쪽 zip 을 열 때 그 안의 사진까지 읽는 것
// jsdom 의 Blob 에는 arrayBuffer 가 없어 node 로 돌린다
import { strFromU8, strToU8, type Zippable, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import { openInnerZips, readZipFiles } from '@/features/bulk-import/zip';

/** 읽은 양을 재는 Blob — 통째로 읽으면 전체 크기가 더해진다 */
class MeteredBlob extends Blob {
  private meter = { bytes: 0 };

  get readBytes() {
    return this.meter.bytes;
  }

  // 자르기만 한 것은 읽은 것이 아니다 — 잘라 낸 조각을 읽은 양까지 처음 파일에 더한다
  override slice(start?: number, end?: number) {
    const part = new MeteredBlob([super.slice(start, end)]);
    part.meter = this.meter;
    return part;
  }

  override arrayBuffer() {
    this.meter.bytes += this.size;
    return super.arrayBuffer();
  }
}

const PHOTO_BYTES = 1_000_000;
const photo = new Uint8Array(PHOTO_BYTES);

const zipOf = (files: Zippable) => new MeteredBlob([zipSync(files)]);

/** 목록의 "푼 크기" 칸만 바꾼 zip — 파일이 하나일 때만 쓴다 */
function zipWithListedSize(files: Zippable, size: number) {
  const bytes = zipSync(files);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // 끝 표시(22바이트)의 16번째 칸에 목록의 자리가 있고, 목록의 24번째 칸이 푼 크기다
  const directoryAt = view.getUint32(bytes.length - 22 + 16, true);
  view.setUint32(directoryAt + 24, size, true);
  return new MeteredBlob([bytes]);
}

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

  it('압축하지 않은 파일의 크기를 속인 zip 은 내용을 읽기 전에 던진다', async () => {
    const file = zipWithListedSize({ 'a.txt': [photo, { level: 0 }] }, 10);

    await expect(readTexts(file)).rejects.toThrow('크기가 실제와 다릅니다');
    expect(file.readBytes).toBeLessThan(PHOTO_BYTES);
  });

  it.each([10, 90])(
    '압축한 60바이트 파일을 %i바이트로 속인 zip 은 던진다',
    async (size) => {
      const file = zipWithListedSize(
        { 'a.txt': strToU8('a'.repeat(60)) },
        size,
      );

      await expect(readTexts(file)).rejects.toThrow('크기가 실제와 다릅니다');
    },
  );
});

describe('openInnerZips', () => {
  const inner = zipSync({
    'photo.jpg': [photo, { level: 0 }],
    'a.txt': strToU8('가나다'),
  });

  it('압축하지 않고 담긴 안쪽 zip 은 그 안의 사진을 읽지 않는다', async () => {
    const file = zipOf({ 'Part-1.zip': [inner, { level: 0 }] });
    const [zip] = await openInnerZips(file);

    expect(await readTexts(zip)).toEqual({
      kind: 'files',
      files: [strToU8('가나다')],
    });
    expect(file.readBytes).toBeLessThan(PHOTO_BYTES);
  });

  it.each([10, inner.length + 10])(
    '압축한 안쪽 zip 의 크기를 %i바이트로 속이면 던진다',
    async (size) => {
      await expect(
        openInnerZips(zipWithListedSize({ 'Part-1.zip': inner }, size)),
      ).rejects.toThrow('크기가 실제와 다릅니다');
    },
  );
});

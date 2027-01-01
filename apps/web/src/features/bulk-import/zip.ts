import { Inflate, inflateSync, strFromU8 } from 'fflate';

export type ZipReadResult =
  /** 고른 파일들의 압축을 푼 내용 — zip 목록에 있는 순서 */
  | { kind: 'files'; files: Uint8Array[] }
  /** 고른 파일을 풀면 상한을 넘는다 */
  | { kind: 'tooLarge' };

interface ReadZipOptions {
  /** 풀 파일을 이름으로 고른다 */
  isWanted: (name: string) => boolean;
  /** 고른 파일들을 푼 크기의 합 상한 */
  maxBytes: number;
}

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  size: number;
  headerOffset: number;
}

// zip 의 세 구역 — 맨 끝 표시(목록의 자리) · 목록(파일마다 이름 · 크기 · 자리) · 파일마다 앞에 붙는 머리. 숫자는 모두 리틀 엔디언이다.
// 형식: https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT 4.3.7 · 4.3.12 · 4.3.16
const END_SIGNATURE = 0x06054b50;
const END_LENGTH = 22;
const END_COMMENT_MAX_LENGTH = 0xffff;
const DIRECTORY_SIGNATURE = 0x02014b50;
const DIRECTORY_LENGTH = 46;
const HEADER_LENGTH = 30;

const METHOD_STORED = 0;
const METHOD_DEFLATED = 8;

/** 안쪽 zip 을 풀 때 한 번에 읽는 양 */
const CHUNK_BYTES = 1024 * 1024;

const SIZE_MISMATCH = 'zip 목록에 적힌 크기가 실제와 다릅니다';

/** zip 의 첫 네 바이트(`PK\x03\x04`)로 본다 — 파일 이름은 바꿀 수 있어 믿지 않는다 */
export async function isZip(file: Blob) {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return [0x50, 0x4b, 0x03, 0x04].every((byte, index) => head[index] === byte);
}

async function readView(file: Blob, start: number, end: number) {
  return new DataView(await file.slice(start, end).arrayBuffer());
}

/** 맥이 압축할 때 끼워 넣는 부가 정보 — 원래 파일과 확장자가 같아 이름만 보면 섞인다 */
const MAC_METADATA_PREFIX = '__MACOSX/';

async function readDirectory(file: Blob) {
  const tailLength = END_LENGTH + END_COMMENT_MAX_LENGTH;
  const tail = await readView(
    file,
    Math.max(file.size - tailLength, 0),
    file.size,
  );
  for (let at = tail.byteLength - END_LENGTH; at >= 0; at -= 1) {
    if (tail.getUint32(at, true) !== END_SIGNATURE) continue;
    const length = tail.getUint32(at + 12, true);
    const start = tail.getUint32(at + 16, true);
    return readView(file, start, start + length);
  }
  throw new Error('zip 의 끝 표시가 없습니다');
}

function readEntries(directory: DataView<ArrayBuffer>): ZipEntry[] {
  const entries: ZipEntry[] = [];
  let at = 0;
  while (at < directory.byteLength) {
    if (directory.getUint32(at, true) !== DIRECTORY_SIGNATURE)
      throw new Error('zip 의 파일 목록이 깨졌습니다');
    const nameLength = directory.getUint16(at + 28, true);
    const extraLength = directory.getUint16(at + 30, true);
    const commentLength = directory.getUint16(at + 32, true);
    entries.push({
      name: strFromU8(
        new Uint8Array(directory.buffer, at + DIRECTORY_LENGTH, nameLength),
      ),
      method: directory.getUint16(at + 10, true),
      compressedSize: directory.getUint32(at + 20, true),
      size: directory.getUint32(at + 24, true),
      headerOffset: directory.getUint32(at + 42, true),
    });
    at += DIRECTORY_LENGTH + nameLength + extraLength + commentLength;
  }
  return entries.filter(({ name }) => !name.startsWith(MAC_METADATA_PREFIX));
}

/** zip 안에서 파일 하나가 놓인 부분 — 자르기만 하고 읽지 않는다 */
async function sliceEntry(
  file: Blob,
  { method, compressedSize, size, headerOffset }: ZipEntry,
) {
  if (method !== METHOD_STORED && method !== METHOD_DEFLATED)
    throw new Error(`모르는 압축 방식입니다: ${method}`);
  // 압축하지 않은 파일은 두 크기가 같다. 다르면 상한을 잰 크기를 믿을 수 없어 읽기 전에 그만둔다
  if (method === METHOD_STORED && compressedSize !== size)
    throw new Error(SIZE_MISMATCH);
  const header = await readView(
    file,
    headerOffset,
    headerOffset + HEADER_LENGTH,
  );
  const start =
    headerOffset +
    HEADER_LENGTH +
    header.getUint16(26, true) +
    header.getUint16(28, true);
  const part = file.slice(start, start + compressedSize);
  if (part.size !== compressedSize) throw new Error('zip 이 잘렸습니다');
  return part;
}

async function readEntry(file: Blob, entry: ZipEntry) {
  const part = await sliceEntry(file, entry);
  const data = new Uint8Array(await part.arrayBuffer());
  if (entry.method === METHOD_STORED) return data;
  const { size } = entry;
  // 목록에 적힌 크기보다 한 칸만 더 준다 — 실제가 더 커도 상한을 넘겨 풀지 않고, 넘친 것은 길이로 안다(딱 맞게 주면 말없이 잘린다)
  const bytes = inflateSync(data, { out: new Uint8Array(size + 1) });
  if (bytes.length !== size) throw new Error(SIZE_MISMATCH);
  return bytes;
}

/** 압축된 부분을 조금씩 풀어 Blob 으로 모은다 — 사진이 든 안쪽 zip 은 수백 MB 여도 한꺼번에 펼치지 않는다 */
async function inflateToBlob(part: Blob, size: number) {
  const chunks: Blob[] = [];
  let length = 0;
  const inflate = new Inflate((chunk) => {
    length += chunk.length;
    if (length > size) throw new Error(SIZE_MISMATCH);
    chunks.push(new Blob([chunk]));
  });
  for (let at = 0; at < part.size; at += CHUNK_BYTES) {
    const { buffer } = await readView(part, at, at + CHUNK_BYTES);
    inflate.push(new Uint8Array(buffer), at + CHUNK_BYTES >= part.size);
  }
  if (length !== size) throw new Error(SIZE_MISMATCH);
  return new Blob(chunks);
}

/** zip 안에 든 zip 을 목록 순서대로 연다. 한 겹만 본다. 압축하지 않고 담겼으면 자리만 잘라 준다 */
export async function openInnerZips(file: Blob): Promise<Blob[]> {
  const zips: Blob[] = [];
  for (const entry of readEntries(await readDirectory(file))) {
    if (!entry.name.toLowerCase().endsWith('.zip')) continue;
    const part = await sliceEntry(file, entry);
    zips.push(
      entry.method === METHOD_STORED
        ? part
        : await inflateToBlob(part, entry.size),
    );
  }
  return zips;
}

/** zip 에 든 파일의 이름 — 내용은 풀지 않는다. 깨진 zip 이면 던진다 */
export async function readZipNames(file: Blob): Promise<string[]> {
  return readEntries(await readDirectory(file)).map(({ name }) => name);
}

/**
 * zip 에서 고른 파일만 읽는다. 끝에 있는 목록으로 자리를 찾아 그 부분만 읽으므로, 함께 든 사진 · 동영상은 메모리에 올리지 않는다.
 * 목록에 적힌 크기로 재서 상한을 넘으면 풀기 전에 그만둔다. 깨졌거나 읽을 수 없는 zip 이면 던진다.
 * 4GB 를 넘거나 파일이 65,535개를 넘는 zip(ZIP64)은 읽지 못해 던진다
 */
export async function readZipFiles(
  file: Blob,
  { isWanted, maxBytes }: ReadZipOptions,
): Promise<ZipReadResult> {
  const entries = readEntries(await readDirectory(file)).filter(({ name }) =>
    isWanted(name),
  );
  const total = entries.reduce((sum, { size }) => sum + size, 0);
  if (total > maxBytes) return { kind: 'tooLarge' };

  const files: Uint8Array[] = [];
  for (const entry of entries) files.push(await readEntry(file, entry));
  return { kind: 'files', files };
}

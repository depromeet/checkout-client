import {
  drawImage,
  type EncodeImageRequest,
  JPEG_QUALITY,
} from '@/features/import/encode-image';

/** 담을 수 없는 이유 (IMPORT-09). `gif` 에는 움직이는 WebP 도 든다. `unsupported` 는 받지 않는 형식, `broken` 은 받는 형식인데 열리지 않는 파일, `unreadable` 은 기기가 내용을 내주지 않은 파일이다 */
export type ImageRejectReason =
  'gif' | 'tooLong' | 'tooLarge' | 'unsupported' | 'broken' | 'unreadable';

export interface PreparedImage {
  /** 서버에 올릴 파일 — JPG 나 PNG 다 */
  image: Blob;
  /** 바꾸기 전 원본의 SHA-256. 서버가 이 값으로 이미 담은 이미지인지 본다 */
  originalHash: string;
}

export type PrepareImageResult =
  | ({ kind: 'ready' } & PreparedImage)
  | { kind: 'rejected'; reason: ImageRejectReason };

type ImageFormat = 'jpeg' | 'png' | 'webp' | 'heic' | 'gif';

interface ImageSize {
  width: number;
  height: number;
}

// 서버 `ImageUpload.kt` · spec `be/api-import.md` I-10 의 기준. 서버는 줄이지 않고 넘으면 거절한다
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SIDE = 2576;
const PATCH_SIDE = 28;
const MAX_PATCHES = 4784;
const LONG_CAPTURE_RATIO = 3;
const LONG_CAPTURE_MAX_WIDTH = 1440;
const LONG_CAPTURE_MAX_HEIGHT = 8000;

// ── 형식 ───────────────────────────────────────────────

const HEADER_LENGTH = 21;
// WebP 는 확장 머리(`VP8X`)의 21번째 바이트에 움직임 표시가 있다. 확장 머리가 없으면 움직이지 않는다
// 형식: https://developers.google.com/speed/webp/docs/riff_container#extended_file_format
const WEBP_FLAGS_AT = 20;
const WEBP_ANIMATION_FLAG = 0b10;
const HEIC_BRANDS = new Set([
  'heic',
  'heix',
  'heim',
  'heis',
  'hevc',
  'hevx',
  'mif1',
  'msf1',
]);

/** 확장자는 틀릴 수 있어 서버처럼 파일 앞부분으로 형식을 본다. 받지 않는 형식이면 null */
async function readImageFormat(file: Blob): Promise<ImageFormat | null> {
  const bytes = new Uint8Array(
    await file.slice(0, HEADER_LENGTH).arrayBuffer(),
  );
  const header = String.fromCharCode(...bytes);
  if (header.startsWith('\xff\xd8\xff')) return 'jpeg';
  if (header.startsWith('\x89PNG\r\n\x1a\n')) return 'png';
  if (header.startsWith('GIF8')) return 'gif';
  if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP') {
    const isAnimated =
      header.slice(12, 16) === 'VP8X' &&
      (header.charCodeAt(WEBP_FLAGS_AT) & WEBP_ANIMATION_FLAG) !== 0;
    // 정지 이미지로 바꾸면 GIF 처럼 한 장면만 남는다
    return isAnimated ? 'gif' : 'webp';
  }
  if (header.slice(4, 8) === 'ftyp' && HEIC_BRANDS.has(header.slice(8, 12)))
    return 'heic';
  return null;
}

// ── 크기 ───────────────────────────────────────────────

const patchesOf = (side: number) => Math.ceil(side / PATCH_SIDE);

/** 비율을 유지해 서버 기준 안으로 줄인 크기. 작은 이미지는 그대로다. 줄여도 너무 긴 캡처면 null */
export function fitImageSize({ width, height }: ImageSize): ImageSize | null {
  if (height > width * LONG_CAPTURE_RATIO) {
    const fittedWidth = Math.min(width, LONG_CAPTURE_MAX_WIDTH);
    // 내리면 세로가 딱 3배가 되어 서버가 일반 이미지로 보고 거절할 수 있다
    const fittedHeight = Math.ceil((height * fittedWidth) / width);
    return fittedHeight > LONG_CAPTURE_MAX_HEIGHT
      ? null
      : { width: fittedWidth, height: fittedHeight };
  }

  const longSide = Math.max(width, height);
  let side = Math.min(longSide, MAX_SIDE);
  const sizeAt = (nextSide: number): ImageSize => ({
    width: Math.max(1, Math.round((width * nextSide) / longSide)),
    height: Math.max(1, Math.round((height * nextSide) / longSide)),
  });
  let size = sizeAt(side);
  // 칸 수는 올림이라 식 하나로 구할 수 없다. 1px 씩 줄여 기준에 드는 가장 큰 크기를 찾는다
  while (patchesOf(size.width) * patchesOf(size.height) > MAX_PATCHES) {
    side -= 1;
    size = sizeAt(side);
  }
  return size;
}

/** 다시 압축하지 않고 원본을 그대로 올려도 되는지. 긴 변만 1px 줄 때도 있어 가로 · 세로를 모두 본다 */
export function canKeepFile(
  format: ImageFormat,
  original: ImageSize,
  fitted: ImageSize,
) {
  return (
    (format === 'jpeg' || format === 'png') &&
    fitted.width === original.width &&
    fitted.height === original.height
  );
}

const EXIF_SEARCH_BYTES = 64 * 1024;

/** 촬영 위치 · 회전 같은 촬영 정보(EXIF)가 든 파일인지. EXIF 는 파일 앞부분에 있다 */
export async function hasExif(file: Blob) {
  const head = await file.slice(0, EXIF_SEARCH_BYTES).arrayBuffer();
  return new TextDecoder('latin1').decode(head).includes('Exif\0\0');
}

// ── 변환 ───────────────────────────────────────────────

/** 브라우저가 읽지 못하는 파일이면 null */
async function decodeImage(
  file: Blob,
  format: ImageFormat,
): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(file);
  } catch {
    if (format !== 'heic') return null;
  }
  // HEIC 를 직접 읽는 브라우저는 사파리뿐이다. 디코더가 3MB 라 필요할 때만 받는다. 받지 못한 것은 파일 탓이 아니라 그대로 던진다
  const { heicTo } = await import('heic-to/csp');
  try {
    return await heicTo({ blob: file, type: 'bitmap' });
  } catch {
    return null;
  }
}

/** 화면에서 압축한다 — 워커에서 캔버스를 쓸 수 없는 브라우저(iOS 16.3 이하)용 */
function encodeOnPage(request: EncodeImageRequest): Promise<Blob> {
  const canvas = document.createElement('canvas');
  const type = drawImage(canvas, request);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        // 사파리는 캔버스 메모리에 상한이 있다. 여러 장을 이어 바꿀 때 쌓이지 않게 바로 비운다
        canvas.width = 0;
        canvas.height = 0;
        if (blob === null) reject(new Error('이미지를 바꾸지 못했습니다'));
        else resolve(blob);
      },
      type,
      JPEG_QUALITY,
    );
  });
}

/** 워커에서 압축한다. 워커를 받지 못한 것은 파일 탓이 아니라 던진다. 한 장마다 새로 띄우고 끝내 메모리를 바로 비운다 */
function encodeInWorker(request: EncodeImageRequest): Promise<Blob> {
  const worker = new Worker(
    new URL('./encode-image.worker.ts', import.meta.url),
    { type: 'module' },
  );
  return new Promise<Blob>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<Blob | null>) => {
      if (data === null) reject(new Error('이미지를 바꾸지 못했습니다'));
      else resolve(data);
    };
    worker.onerror = () => reject(new Error('이미지를 바꾸지 못했습니다'));
    // 펼친 이미지는 수십 MB 라 복사하지 않고 넘긴다 — 넘긴 뒤에는 여기서 쓸 수 없다
    worker.postMessage(request, [request.bitmap]);
  }).finally(() => worker.terminate());
}

function encodeImage(request: EncodeImageRequest): Promise<Blob> {
  return typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined'
    ? encodeOnPage(request)
    : encodeInWorker(request);
}

async function hashOf(file: Blob) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    await file.arrayBuffer(),
  );
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
}

/**
 * 고른 이미지를 서버가 받는 형식과 크기로 바꾼다 (IMPORT-09). 이미 기준에 맞고 촬영 정보가 없는 JPG · PNG 는 다시 압축하지 않고 그대로 준다.
 * 담을 수 없는 이미지는 이유를 돌려주고, 파일과 상관없는 실패(HEIC 디코더를 받지 못함 등)는 던진다
 */
export async function prepareImage(picked: Blob): Promise<PrepareImageResult> {
  // Android 크롬은 고른 직후 같은 파일을 여러 번 읽으면 실패한다(#440 실기기 확인). 한 번만 메모리로 읽어 두고 쓴다
  let file;
  try {
    file = new Blob([await picked.arrayBuffer()], { type: picked.type });
  } catch {
    return { kind: 'rejected', reason: 'unreadable' };
  }
  const format = await readImageFormat(file);
  if (format === null) return { kind: 'rejected', reason: 'unsupported' };
  if (format === 'gif') return { kind: 'rejected', reason: 'gif' };

  const bitmap = await decodeImage(file, format);
  if (bitmap === null) return { kind: 'rejected', reason: 'broken' };
  try {
    const size = fitImageSize(bitmap);
    if (size === null) return { kind: 'rejected', reason: 'tooLong' };

    // 형식을 파일 이름으로 정한 `type` 은 틀릴 수 있어 내용으로 본 형식으로 바꿔 단다
    // 촬영 정보가 있으면 작아도 다시 만들어 지운다 — 촬영 위치가 서버에 남고, 서버는 회전하기 전 크기로 재서 긴 이미지를 거절한다
    const image =
      canKeepFile(format, bitmap, size) && !(await hasExif(file))
        ? file.slice(0, file.size, `image/${format}`)
        : await encodeImage({ bitmap, ...size, format });
    if (image.size > MAX_BYTES) return { kind: 'rejected', reason: 'tooLarge' };
    return { kind: 'ready', image, originalHash: await hashOf(file) };
  } finally {
    bitmap.close();
  }
}

export interface PreparedImages {
  /** 담을 수 있는 이미지 — 고른 순서 그대로다 */
  images: PreparedImage[];
  /** 담을 수 없어 뺀 장수 */
  rejectedCount: number;
}

/**
 * 여러 장을 바꾸고 담을 수 없는 것만 뺀다 (IMPORT-09). 함께 펼치면 휴대폰 메모리가 모자랄 수 있어 한 장씩 한다.
 * 파일과 상관없는 실패는 `prepareImage` 처럼 던진다 — 여러 장은 모두 담거나 하나도 담지 않는다
 */
export async function prepareImages(
  files: readonly Blob[],
): Promise<PreparedImages> {
  const images: PreparedImage[] = [];
  let rejectedCount = 0;
  for (const file of files) {
    const result = await prepareImage(file);
    if (result.kind === 'ready')
      images.push({ image: result.image, originalHash: result.originalHash });
    else rejectedCount += 1;
  }
  return { images, rejectedCount };
}

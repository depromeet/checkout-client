/**
 * 펼친 이미지를 줄여 그리고 JPG · PNG 로 압축하는 일 — 워커(`encode-image.worker.ts`)와 화면(`import-image.ts`)이 같이 쓴다.
 * 워커에서도 돌아 `document` · `window` 를 쓰지 않는다
 */
export interface EncodeImageRequest {
  bitmap: ImageBitmap;
  width: number;
  height: number;
  /** 원본 형식. 투명한 곳이 있을 수 있는 `png` · `webp` 만 결과 형식을 가른다 */
  format: 'jpeg' | 'png' | 'webp' | 'heic';
}

export const JPEG_QUALITY = 0.9;

function hasTransparentPixel({ data }: ImageData) {
  for (let alphaAt = 3; alphaAt < data.length; alphaAt += 4) {
    if (data[alphaAt] !== 255) return true;
  }
  return false;
}

/** 줄여 그리고, 압축할 형식을 돌려준다 */
export function drawImage(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  { bitmap, width, height, format }: EncodeImageRequest,
): 'image/png' | 'image/jpeg' {
  canvas.width = width;
  canvas.height = height;
  // 두 캔버스의 `getContext` 는 모양이 달라 합친 타입으로는 부를 수 없다
  const context =
    'convertToBlob' in canvas
      ? canvas.getContext('2d')
      : canvas.getContext('2d');
  if (context === null) throw new Error('캔버스를 쓸 수 없습니다');
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);

  // JPG 에는 투명이 없어 투명한 곳이 검게 나온다
  const keepsPng =
    format === 'png' ||
    (format === 'webp' &&
      hasTransparentPixel(context.getImageData(0, 0, width, height)));
  return keepsPng ? 'image/png' : 'image/jpeg';
}

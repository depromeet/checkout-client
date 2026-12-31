/**
 * 이미지 한 장을 화면과 따로 압축하는 워커 — 압축한 파일을, 하지 못했으면 null 을 보낸다.
 * Android 앱의 웹뷰에서는 화면의 `canvas.toBlob` 이 한 장에 4초쯤 걸린다(#488 실기기 확인)
 */
import {
  drawImage,
  type EncodeImageRequest,
  JPEG_QUALITY,
} from '@/features/import/encode-image';

async function encode(request: EncodeImageRequest): Promise<Blob | null> {
  try {
    const canvas = new OffscreenCanvas(request.width, request.height);
    const type = drawImage(canvas, request);
    return await canvas.convertToBlob({ type, quality: JPEG_QUALITY });
  } catch {
    return null;
  } finally {
    request.bitmap.close();
  }
}

self.addEventListener(
  'message',
  async ({ data }: MessageEvent<EncodeImageRequest>) => {
    self.postMessage(await encode(data));
  },
);

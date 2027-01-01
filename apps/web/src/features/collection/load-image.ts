import { toSafeExternalUrl } from '@/lib/safe-url';

/** 불러온 이미지 — 크게 볼 때 화면에 맞추려고 원래 크기를 함께 쥔다 */
export interface LoadedImage {
  src: string;
  width: number;
  height: number;
}

/**
 * 화면에 그리기 전에 이미지를 불러온다 — 불러오지 못하면 화면을 바꾸지 않고 알리려고.
 * 썸네일과 같은 주소라 보통 이미 받아 둔 것을 바로 준다. 썸네일(`CollectionItemDetailMedia`)처럼 `no-referrer` 로 부른다
 */
export function loadImage(src: string): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    if (toSafeExternalUrl(src) === null) {
      reject(new Error('이미지로 열 수 없는 주소입니다'));
      return;
    }
    const image = new Image();
    image.referrerPolicy = 'no-referrer';
    image.onload = () =>
      resolve({ src, width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error('이미지를 불러오지 못했습니다'));
    image.src = src;
  });
}

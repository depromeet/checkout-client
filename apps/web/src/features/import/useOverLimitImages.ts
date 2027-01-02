import { useRef, useState } from 'react';

import {
  prepareImage,
  type PrepareImageResult,
} from '@/features/import/import-image';

/** 미리보기 칸. `loading` 은 파일을 읽거나 보여 줄 수 있게 변환하는 중, `failed` 는 끝내 보여 줄 수 없는 것이다 */
export type ImagePreview =
  { kind: 'loading' } | { kind: 'shown'; url: string } | { kind: 'failed' };

/** 뺄 것을 고를 이미지 한 장 */
export interface PickedImage {
  /** 한 번 읽어 둔 복사본. 미리보기와 준비가 같이 쓴다. 읽지 못했으면 고른 파일 그대로라 준비할 때 빠진다 */
  file: Promise<Blob>;
  /** 미리보기 때문에 먼저 시작한 준비 — 담을 때 다시 하지 않고 이 결과를 쓴다. 시작하지 않았거나 실패했으면 null */
  prepared: Promise<PrepareImageResult> | null;
  preview: ImagePreview;
}

interface OverLimitImages {
  /** 고른 순서대로 */
  images: PickedImage[];
  /** 담을 수 있는 장수 */
  limit: number;
}

async function copyToMemory(file: File): Promise<Blob | null> {
  try {
    return new Blob([await file.arrayBuffer()], { type: file.type });
  } catch {
    return null;
  }
}

/**
 * 한 번에 담을 수 있는 장수보다 많이 고른 이미지 — 뺄 것을 고르는 동안 들고 있다(PRD IMPORT-09).
 * Android 크롬은 고른 파일을 여러 번 읽으면 실패해(#440), 미리보기가 원본을 읽지 않게 한 번만 메모리로 읽어 둔다.
 * 원본을 바로 보이고, 브라우저가 그리지 못하는 것(사파리 밖의 HEIC)만 변환해 채운다.
 */
export function useOverLimitImages() {
  const [picked, setPicked] = useState<OverLimitImages | null>(null);
  // 지금 만든 미리보기 주소. 새로 고르거나 닫으면 새 배열로 바뀌어, 앞에서 늦게 끝난 것을 가려낸다
  const previewUrlsRef = useRef<string[]>([]);
  // 함께 펼치면 휴대폰 메모리가 모자랄 수 있어 변환은 한 장씩 한다
  const convertQueueRef = useRef<Promise<void>>(Promise.resolve());

  // 이번에 고른 것을 담지 않고 나갔는지. 담기 시작했으면 남긴 것을 마저 읽어야 한다
  const sessionRef = useRef({ isCanceled: false });

  /** 담기 시작했을 때 — 남긴 이미지는 담는 쪽이 이어서 읽는다 */
  const clear = () => {
    for (const url of previewUrlsRef.current) URL.revokeObjectURL(url);
    previewUrlsRef.current = [];
    setPicked(null);
  };

  /** 담지 않고 나갈 때 — 아직 읽지 않은 파일은 읽지 않는다 */
  const cancel = () => {
    sessionRef.current.isCanceled = true;
    clear();
  };

  const updateImage = (index: number, change: Partial<PickedImage>) =>
    setPicked((current) =>
      current === null
        ? null
        : {
            ...current,
            images: current.images.map((image, at) =>
              at === index ? { ...image, ...change } : image,
            ),
          },
    );

  const showPreview = (index: number, image: Blob) => {
    const url = URL.createObjectURL(image);
    previewUrlsRef.current.push(url);
    updateImage(index, { preview: { kind: 'shown', url } });
  };

  const start = (files: readonly File[], limit: number) => {
    clear();
    const previewUrls = previewUrlsRef.current;
    const isStale = () => previewUrlsRef.current !== previewUrls;
    const session = { isCanceled: false };
    sessionRef.current = session;

    // 함께 읽으면 휴대폰 메모리가 모자랄 수 있어 앞 장을 다 읽은 뒤 다음 장을 읽는다
    let previous: Promise<unknown> = Promise.resolve();
    const images = files.map((file, index): PickedImage => {
      const copied = previous.then(async () => {
        if (session.isCanceled) return file;
        const copy = await copyToMemory(file);
        if (!isStale()) {
          if (copy === null)
            updateImage(index, { preview: { kind: 'failed' } });
          else showPreview(index, copy);
        }
        return copy ?? file;
      });
      previous = copied;
      return { file: copied, prepared: null, preview: { kind: 'loading' } };
    });
    setPicked({ images, limit });
  };

  /** 브라우저가 그리지 못한 이미지를 담을 때처럼 준비해 그 그림을 보인다 */
  const convertPreview = (index: number) => {
    if (picked === null) return;
    const { file, prepared } = picked.images[index];
    // 준비한 그림도 그리지 못했다
    if (prepared !== null) {
      updateImage(index, { preview: { kind: 'failed' } });
      return;
    }
    updateImage(index, { preview: { kind: 'loading' } });

    const previewUrls = previewUrlsRef.current;
    const isStale = () => previewUrlsRef.current !== previewUrls;
    convertQueueRef.current = convertQueueRef.current.then(async () => {
      // 차례가 오기 전에 나갔거나 담기 시작했다 — 남긴 것은 담는 쪽이 준비한다
      if (isStale()) return;
      const preparing = file.then(prepareImage);
      updateImage(index, { prepared: preparing });
      try {
        const result = await preparing;
        if (isStale()) return;
        if (result.kind === 'ready') showPreview(index, result.image);
        else updateImage(index, { preview: { kind: 'failed' } });
      } catch {
        // 변환 도구를 받지 못했다 — 담을 때 다시 해 본다
        if (!isStale())
          updateImage(index, { prepared: null, preview: { kind: 'failed' } });
      }
    });
  };

  return { picked, start, convertPreview, clear, cancel };
}

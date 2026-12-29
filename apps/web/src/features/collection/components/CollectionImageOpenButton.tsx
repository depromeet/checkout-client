'use client';

import { useState } from 'react';

import { Button } from '@/components/button/Button';
import { useLoadItemImage } from '@/features/collection/collection-queries';
import { CollectionImageViewer } from '@/features/collection/components/CollectionImageViewer';
import type { DetailToast } from '@/features/collection/utils';

interface CollectionImageOpenButtonProps {
  itemId: number;
  url: string;
  /** 이미지 이름 — 저장물 제목 */
  title: string;
  /** 이미지를 크게 열었다 — 열기 기록 */
  onOpen: () => void;
  onNotify: (toast: DetailToast) => void;
}

const OPEN_LABEL = '크게 보기';

/**
 * 이미지 저장물의 [크게 보기] (INSIGHT-05). 이미지를 먼저 불러온 뒤에 연다 —
 * 불러오지 못하면 화면을 바꾸지 않고 토스트로 알린다 (시안 "이미지 크게보기")
 */
export function CollectionImageOpenButton({
  itemId,
  url,
  title,
  onOpen,
  onNotify,
}: CollectionImageOpenButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const image = useLoadItemImage(itemId);

  const handleOpen = () => {
    image.mutate(url, {
      onSuccess: () => {
        setIsOpen(true);
        onOpen();
      },
      onError: () =>
        onNotify({
          message: '이미지를 불러오지 못했어요.',
          status: 'negative',
          undo: null,
        }),
    });
  };

  return (
    <>
      <Button
        aria-label={OPEN_LABEL}
        aria-busy={image.isPending}
        onClick={handleOpen}
        className="w-full"
      >
        {image.isPending ? (
          <span
            aria-hidden="true"
            className="size-dimension-20 animate-spin rounded-full border-2 border-white border-l-transparent motion-reduce:animate-none"
          />
        ) : (
          OPEN_LABEL
        )}
      </Button>
      {image.data !== undefined && (
        <CollectionImageViewer
          image={image.data}
          alt={title}
          open={isOpen}
          onOpenChange={setIsOpen}
        />
      )}
    </>
  );
}

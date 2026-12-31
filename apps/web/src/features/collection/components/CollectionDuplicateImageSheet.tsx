'use client';

/**
 * 이미 담은 이미지 안내 — 시안 `IMPORT-09 · 하나씩 담기 · 중복인 경우`(5299:14797).
 * 서버는 기존 저장물의 id 만 줘 제목 · 정리 상태는 정리 상태 확인(S-12)으로 받는다. 받지 못해도 창은 쓸 수 있어 경계로 감싸지 않는다(C-17 예외) —
 * 받기 전 · 실패 · 제목이 없을 때는 제목 자리를 비우고, [보러가기]는 상세로 간다(상세가 정리 중 · 실패를 그린다).
 * [보러가기]는 정리 중이면 컬렉션 전체 목록, 아니면 상세로 간다(PRD 4-1 '이미 저장한 링크').
 * 부모가 대상이 있을 때만 그린다(C-22).
 */
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MouseEvent } from 'react';

import { useQuery } from '@tanstack/react-query';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';
import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { collectionQueries } from '@/features/collection/collection-queries';
import { isOrganizing } from '@/features/collection/utils';
import type { DuplicateImage } from '@/features/import/components/SaveImage';
import { collectionItemRoute, ROUTES } from '@/lib/routes';

const TITLE = '이미 담아둔 정보예요';

// 이동이라 `Button` 대신 링크로 그린다(C-42) — 모양은 `Button` Primary · Large 와 같다
// ⚠️ C-56 예외: 그라데이션 값은 토큰이 없다(`Button` 과 같은 값)
const VIEW_LINK_CLASS =
  'inline-flex h-dimension-56 items-center justify-center rounded-16 bg-primary-500 bg-[radial-gradient(60%_160%_at_0%_100%,rgb(255_138_102/0.8)_0%,rgb(255_106_69/0.8)_35%,rgb(255_69_36/0)_90%)] px-20 typo-body-1-normal-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 active:bg-primary-600';

interface CollectionDuplicateImageSheetProps {
  image: DuplicateImage;
  onClose: () => void;
}

export function CollectionDuplicateImageSheet({
  image,
  onClose,
}: CollectionDuplicateImageSheetProps) {
  const router = useRouter();
  const { data } = useQuery(collectionQueries.statuses([image.itemId]));
  // 그새 지운 저장물이면 목록이 비어 온다 — 상세가 없는 저장물 화면을 그린다
  const item = data === undefined ? undefined : data.items.at(0);
  const viewHref =
    item !== undefined && isOrganizing(item)
      ? ROUTES.collectionAll
      : collectionItemRoute(image.itemId, 'duplicate');

  // 창이 쌓은 기록 칸을 먼저 걷고 옮긴다. 새 탭 열기 같은 클릭은 브라우저에 맡긴다(`DuplicateDialog` 와 같다)
  const handleView = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    leaveModalHistory(() => router.push(viewHref));
  };

  return (
    <BottomSheet
      open
      onOpenChange={onClose}
      handle
      aria-label={TITLE}
      closeOnBackdropClick
    >
      {/* 공용 시트 콘텐츠 자리의 위 8 을 걷어 시안 헤더(높이 56)가 손잡이 바로 아래에 붙게 한다 */}
      <h2 className="-mt-8 flex h-56 items-center typo-heading-2-bold text-gray-850">
        {TITLE}
      </h2>
      <div className="flex items-start gap-14 p-16">
        <div className="relative size-dimension-56 shrink-0 overflow-hidden rounded-12 bg-gray-50">
          <Image
            src={image.previewUrl}
            alt=""
            fill
            sizes="56px"
            unoptimized
            className="object-cover"
          />
        </div>
        <p className="line-clamp-2 min-w-0 flex-1 py-2 typo-label-1-normal-bold wrap-anywhere text-gray-400">
          {item === undefined ? null : item.title}
        </p>
      </div>
      <div className="flex gap-8 pt-40 pb-12 *:flex-1">
        <Button variant="secondary" onClick={onClose}>
          닫기
        </Button>
        <Link href={viewHref} className={VIEW_LINK_CLASS} onClick={handleView}>
          보러가기
        </Link>
      </div>
    </BottomSheet>
  );
}

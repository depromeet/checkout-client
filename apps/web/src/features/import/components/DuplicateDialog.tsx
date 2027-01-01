'use client';

/**
 * 이미 저장한 링크 팝업 — 시안 `IMPORT-01 · 중복된 정보 팝업`(3177:30257), 스펙 I-1 200 `alreadySaved`.
 * 테두리 상자(시안 `Content Card`)에 기존 저장물의 제목(두 줄까지, 없으면 링크)과 플랫폼 · 처음 저장한 날짜 배지를 보여 준다.
 * [닫기] Secondary · [보러가기] Primary 를 같은 폭으로 나란히 둔다(Dialog Type=Double).
 * [보러가기]는 정리 중이면 컬렉션 전체 목록, 아니면 상세로 간다(PRD 4-1 '이미 저장한 링크', `isOrganizingCard`) — 이미지 쪽 안내(`CollectionDuplicateImageSheet`)와 같다.
 * 부모가 대상(`item`)이 있을 때만 그린다(C-22).
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MouseEvent } from 'react';

import { Badge } from '@/components/badge/Badge';
import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { isOrganizingCard } from '@/features/import/utils';
import type { ImportCard } from '@/lib/api/import-card.schema';
import { formatKoreaDate } from '@/lib/korea-date';
import { collectionItemRoute, ROUTES } from '@/lib/routes';

interface DuplicateDialogProps {
  item: ImportCard;
  onClose: () => void;
}

// 이동이라 `Button` 대신 링크로 그린다(C-42) — 모양은 `Button` Primary · Medium 과 같다
const VIEW_LINK_CLASS =
  'inline-flex h-dimension-48 items-center justify-center gap-4 rounded-10 bg-primary-500 px-16 typo-body-2-normal-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 active:bg-primary-600';

export function DuplicateDialog({ item, onClose }: DuplicateDialogProps) {
  const router = useRouter();
  const viewHref = isOrganizingCard(item)
    ? ROUTES.collectionAll
    : collectionItemRoute(item.itemId, 'duplicate');
  // 창이 쌓은 기록 칸을 먼저 걷고 옮긴다 — 남기면 상세에서 뒤로 가기를 두 번 눌러야 컬렉션으로 돌아온다.
  // 수정 키 · 주 버튼이 아닌 클릭(새 탭 열기 등)은 이 탭이 그대로라 브라우저에 맡긴다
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
  const badges = [item.platformName, formatKoreaDate(item.savedAt)].filter(
    (badge) => badge !== null,
  );

  return (
    <Dialog
      open
      onOpenChange={onClose}
      variant="double"
      title="이미 담아둔 정보예요."
      content={
        <div className="flex flex-col gap-8 rounded-12 border border-gray-100 p-16">
          <p className="line-clamp-2 typo-label-1-normal-bold wrap-anywhere text-gray-900">
            {item.title ?? item.originalUrl}
          </p>
          <div className="flex flex-wrap gap-4">
            {badges.map((badge) => (
              <Badge key={badge} variant="tonal">
                {badge}
              </Badge>
            ))}
          </div>
        </div>
      }
      actions={
        <>
          <Button variant="secondary" size="medium" onClick={onClose}>
            닫기
          </Button>
          <Link
            href={viewHref}
            className={VIEW_LINK_CLASS}
            onClick={handleView}
          >
            보러가기
          </Link>
        </>
      }
    />
  );
}

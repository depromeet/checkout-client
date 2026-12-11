'use client';

/**
 * 이미 저장한 링크 팝업 — 시안 `IMPORT-01 · 중복된 정보 팝업`(3177:30257), 스펙 I-1 200 `alreadySaved`.
 * 테두리 상자(시안 `Content Card`)에 기존 저장물의 제목(두 줄까지, 없으면 링크)과 플랫폼 · 처음 저장한 날짜 배지를 보여 준다.
 * [닫기] Secondary · [보러가기] Primary 를 같은 폭으로 나란히 둔다(Dialog Type=Double).
 * [보러가기]는 기존 저장물이 컬렉션에 들어가 있으면(`inCollection`) 그 상세로 간다 — 가져오기에서 들어간 것으로 남겨(`from=import`) 조회 기록은 `IMPORT_DETAIL`, 뒤로 가기는 가져오기 탭이다.
 * 아니면(정리 전 · 정리 중 · 카테고리가 없는 정리 실패) 상세가 아니라 가져오기 탭 정리 상태 목록의 전체로 간다(스펙 I-1, PRD 4-1 '이미 저장한 링크').
 * 가져오기 탭 안에서 띄웠으면 옮길 곳이 지금 화면이라 이동하지 않고 창을 닫고 목록을 전체로 바꾼다(`onViewImportList`) — 미분류를 보고 있었어도 전체가 보인다.
 * 다른 탭(챗봇 [첫 링크 담기] 시트)이면 가져오기 탭으로 옮긴다.
 * 부모가 대상(`item`)이 있을 때만 그린다(C-22).
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MouseEvent } from 'react';

import { Badge } from '@/components/badge/Badge';
import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import type { ImportCard } from '@/lib/api/import-card.schema';
import { formatKoreaDate } from '@/lib/korea-date';
import { collectionItemRoute, ROUTES } from '@/lib/routes';

interface DuplicateDialogProps {
  item: ImportCard;
  /**
   * 가져오기 탭 안에서 띄웠을 때 — 컬렉션에 없는 저장물의 [보러가기]가 이동 대신 부른다(목록을 전체로 바꾼다).
   * 다른 탭이면 `null` — [보러가기]가 가져오기 탭으로 옮긴다
   */
  onViewImportList: (() => void) | null;
  onClose: () => void;
}

// 이동이라 `Button` 대신 링크로 그린다(C-42) — 모양은 `Button` Primary · Medium 과 같다
const VIEW_LINK_CLASS =
  'inline-flex h-dimension-48 items-center justify-center gap-4 rounded-10 bg-primary-500 px-16 typo-body-2-normal-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 active:bg-primary-600';

export function DuplicateDialog({
  item,
  onViewImportList,
  onClose,
}: DuplicateDialogProps) {
  const router = useRouter();
  const viewHref = item.inCollection
    ? collectionItemRoute(item.itemId, 'import')
    : ROUTES.import;
  // 컬렉션에 없는 저장물을 가져오기 탭 안에서 보러 갈 때만 있다 — 옮길 곳이 지금 화면이라 이동하지 않는다
  const viewInPlace = item.inCollection ? null : onViewImportList;
  // 창이 쌓은 기록 칸을 먼저 걷고 옮긴다 — 남기면 상세에서 뒤로 가기를 두 번 눌러야 가져오기로 돌아온다.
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
  // 이동이 아니어도 창이 쌓은 칸은 걷는다 — 남기면 목록에서 뒤로 가기를 한 번 더 눌러야 탭을 떠난다.
  // 걷히면 뒤로 가기로 창이 닫히지만, 맨 위가 우리 칸이 아니면 걷지 않고 바로 부르므로 여기서도 닫는다
  const handleViewInPlace = (showImportList: () => void) => {
    leaveModalHistory(() => {
      onClose();
      showImportList();
    });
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
          {viewInPlace === null ? (
            <Link
              href={viewHref}
              className={VIEW_LINK_CLASS}
              onClick={handleView}
            >
              보러가기
            </Link>
          ) : (
            // 화면을 옮기지 않고 지금 화면의 탭만 바꿔 링크 대신 버튼이다(C-42)
            <Button
              variant="primary"
              size="medium"
              onClick={() => handleViewInPlace(viewInPlace)}
            >
              보러가기
            </Button>
          )}
        </>
      }
    />
  );
}

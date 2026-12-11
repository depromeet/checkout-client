/**
 * 정리 상태 카드 — 디자인 시스템 Patterns `Import Card` · 가져오기 화면 시안 `IMPORT-04 정리 현황`.
 * 위쪽은 플랫폼 이름 · 정리 시작 시점과 제목(없으면 링크), 오른쪽에 상태 칩(공용 `Badge` Small · Tonal).
 * 카드 바탕 흰색 · 모서리 12 · 안쪽 12 · 간격 8, 위쪽 줄 `Caption 1/Regular` gray-500(시안 gray-300 은 대비가 모자라 디자인 파트 답변으로 바꿈, C-43), 제목 `Label 1 Normal/Bold` gray-900.
 * 아래 줄(시안 `Status Row`)은 구분선 gray-50 · 위 6 · 간격 8, 문구 `Caption 1/Regular` gray-500 — 무엇을 보일지는 `cardStatusRow`.
 * [다시 정리하기]는 공용 `TextAction`(Size=S, 시안 문구 그대로)이다. 누를 수 없을 때는 버튼을 끈다(`disabled`).
 * 정리 실패 · 칩 없는 카드는 누르면 그 저장물 상세로 간다(`?from=import` — 뒤로 가면 가져오기 탭). 정리 전 · 정리 중은 가지 않는다(`opensDetail`).
 * 링크는 위쪽 줄이고, 그 덮개(`after:`)가 카드 전체를 덮어
 * 아래 줄 어디를 눌러도 간다. [다시 정리하기]는 덮개 위로 올려(`relative`) 링크 안에 버튼을 넣지 않고도 따로 눌린다.
 * [다시 정리하기]를 보내는 동안(`retrying`)은 아래 줄 없이 '정리 중' 칩만 보인다(12/10 결정 — "카테고리 분류 중"은 메모 기반 자동 분류 · 다시 분류 중에만).
 * 실패하면 정리 실패 카드로 돌아오고 따로 알리지 않는다 — 카드가 바뀌는 것으로 결과를 알 수 있다(디자인 답변, 시안 `IMPORT-04 · 정리 현황 · 바텀시트 접음`)
 */
import Link from 'next/link';
import type { ComponentProps } from 'react';

import { Badge } from '@/components/badge/Badge';
import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';
import { TextAction } from '@/components/text-action/TextAction';
import {
  cardStatusRow,
  formatRequestedAgo,
  opensDetail,
} from '@/features/import/utils';
import type {
  ImportCard as ImportCardData,
  ImportChip,
} from '@/lib/api/import-card.schema';
import { cn } from '@/lib/cn';
import { collectionItemRoute } from '@/lib/routes';

interface Chip {
  label: string;
  color: ComponentProps<typeof Badge>['color'];
}

// 시안 칩: 정리 전 회색 · 정리 중 하늘색 · 정리 실패 빨강 — 모두 Badge Tonal
const CHIP: Record<ImportChip, Chip> = {
  PENDING: { label: '정리 전', color: 'neutral' },
  PROCESSING: { label: '정리 중', color: 'secondary' },
  FAILED: { label: '정리 실패', color: 'negative' },
};

interface ImportCardProps {
  card: ImportCardData;
  /** 정리 시작 시점("3분 전")을 셀 지금 시각 — 화면이 넘긴다 */
  now: number;
  /** [다시 정리하기]를 보내는 중인가 */
  retrying: boolean;
  /** [다시 정리하기]를 누르면 — 화면이 I-3 을 부른다 */
  onRetry: () => void;
}

export function ImportCard({ card, now, retrying, onRetry }: ImportCardProps) {
  const shownChip = retrying ? 'PROCESSING' : card.chip;
  const chip = shownChip === null ? null : CHIP[shownChip];
  const row = cardStatusRow(card, retrying);
  const hasRetry =
    row !== null && row.kind === 'failed' && row.retry !== 'hidden';
  const header = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <p className="flex gap-4 typo-caption-1-regular text-gray-500">
          {/* 도메인이 없는 주소(IP 등)는 플랫폼 이름이 없다 — 시간만 보인다. 시안 없음, 디자인 확인 필요 */}
          {card.platformName !== null && (
            <>
              <span>{card.platformName}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{formatRequestedAgo(card.requestedAt, now)}</span>
        </p>
        <p className="truncate typo-label-1-normal-bold text-gray-900">
          {card.title ?? card.originalUrl}
        </p>
      </div>
      {chip !== null && (
        <Badge variant="tonal" color={chip.color}>
          {chip.label}
        </Badge>
      )}
    </>
  );

  return (
    <div className="relative flex flex-col gap-8 rounded-12 bg-white p-12">
      {opensDetail(shownChip) ? (
        <Link
          href={collectionItemRoute(card.itemId, 'import')}
          className="flex items-start gap-8 after:absolute after:inset-0 after:rounded-12 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-gray-900"
        >
          {header}
        </Link>
      ) : (
        <div className="flex items-start gap-8">{header}</div>
      )}
      {row !== null && (
        // [다시 정리하기]가 있는 줄은 시안 `Status Row` 높이 35 고정 — 버튼이 시안(Text Action XS 28)보다 낮아(Size=S 24) 줄 높이로 맞춘다.
        // ⚠️ C-56 예외: 시안 `Status Row` 높이(35) — 토큰 이름 없는 고정값이고 크기 토큰에도 없다
        <div
          className={cn(
            'flex items-center gap-8 border-t border-gray-50 pt-6',
            hasRetry && 'h-[35px]',
          )}
        >
          {row.kind === 'reclassifying' && <LoadingIndicator />}
          <p className="min-w-0 flex-1 typo-caption-1-regular text-gray-500">
            {row.message}
          </p>
          {hasRetry && (
            <TextAction
              className="relative"
              disabled={row.retry === 'disabled'}
              onClick={onRetry}
            >
              다시 정리하기
            </TextAction>
          )}
        </div>
      )}
    </div>
  );
}

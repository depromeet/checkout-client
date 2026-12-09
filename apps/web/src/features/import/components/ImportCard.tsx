/**
 * 정리 상태 카드 — 디자인 시스템 Patterns `Import Card` · 가져오기 화면 시안 `IMPORT-04 정리 현황`.
 * 위쪽은 플랫폼 이름 · 정리 시작 시점과 제목(없으면 링크), 오른쪽에 상태 칩(공용 `Badge` Small · Tonal).
 * 카드 바탕 흰색 · 모서리 12 · 안쪽 12 · 간격 8, 위쪽 줄 `Caption 1/Regular` gray-400, 제목 `Label 1 Normal/Bold` gray-900.
 * 아래 줄(시안 `Status Row`)은 구분선 · 위 6 · 간격 8, 문구 `Caption 1/Regular` gray-500 — 무엇을 보일지는 `cardStatusRow`.
 * [다시 정리하기]는 공용 `TextAction`(Size=S, 시안 문구 그대로)이다. 누를 수 없을 때는 버튼을 끈다(`disabled`).
 * [다시 정리하기]를 보내는 동안(`retrying`)은 정리 중 칩과 아래 줄의 로딩 · "카테고리 분류 중"을 보인다. 실패하면 정리 실패 카드로 돌아오고 따로 알리지 않는다 —
 * 카드가 바뀌는 것으로 결과를 알 수 있다(디자인 답변, 시안 `IMPORT-04 · 정리 현황 · 바텀시트 접음`)
 */
import type { ComponentProps } from 'react';

import { Badge } from '@/components/badge/Badge';
import { TextAction } from '@/components/text-action/TextAction';
import type {
  ImportCard as ImportCardData,
  ImportChip,
} from '@/features/import/api/import-card.schema';
import { LoadingIndicator } from '@/features/import/components/LoadingIndicator';
import { cardStatusRow, formatRequestedAgo } from '@/features/import/utils';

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

  return (
    <div className="flex flex-col gap-8 rounded-12 bg-white p-12">
      <div className="flex items-start gap-8">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <p className="flex gap-4 typo-caption-1-regular text-gray-400">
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
      </div>
      {row !== null && (
        <div className="flex items-center gap-8 border-t border-gray-150 pt-6">
          {row.kind === 'reclassifying' && <LoadingIndicator />}
          <p className="min-w-0 flex-1 typo-caption-1-regular text-gray-500">
            {row.message}
          </p>
          {row.kind === 'failed' && row.retry !== 'hidden' && (
            <TextAction disabled={row.retry === 'disabled'} onClick={onRetry}>
              다시 정리하기
            </TextAction>
          )}
        </div>
      )}
    </div>
  );
}

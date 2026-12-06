/**
 * 정리 상태 카드 — 디자인 시스템 Patterns `Import Card` · 가져오기 화면 시안 `IMPORT-04 정리 현황`.
 * 위쪽은 플랫폼 이름 · 정리 시작 시점과 제목(없으면 링크), 오른쪽에 상태 칩.
 * 카드 바탕 흰색 · 모서리 12 · 안쪽 12 · 간격 8, 위쪽 줄 `Caption 1/Regular` gray-400, 제목 `Label 1 Normal/Bold` gray-900.
 * ⚠️ 임시: 칩은 공용 `ContentBadge` 로 그린다 — 시안 `Status Badge`(높이 18 · 모서리 4)와 크기 · 색이 조금 다르다.
 * 공용 Badge 를 시안에 맞추는 #32 ~ #34 가 끝나면 그 컴포넌트로 바꾼다.
 * 아래 줄(시안 `Status Row`)은 구분선 · 위 6 · 간격 8, 문구 `Caption 1/Regular` gray-500 — 무엇을 보일지는 `cardStatusRow`.
 * ⚠️ 임시: [다시 정리]는 공용 `TextButton`(Assistive)으로 그린다 — 시안 `Text Action`(높이 28 · 밑줄 · gray-900)과 다르다.
 * 공용 Text Action 이 생기면 바꾼다. 누를 수 없을 때는 버튼을 끈다(`disabled`).
 */
import { ContentBadge } from '@/components/content-badge/ContentBadge';
import { TextButton } from '@/components/text-button/TextButton';
import type {
  ImportCard as ImportCardData,
  ImportChip,
} from '@/features/import/api/import-card.schema';
import { LoadingIndicator } from '@/features/import/components/LoadingIndicator';
import {
  type CardStatusRow,
  cardStatusRow,
  formatRequestedAgo,
} from '@/features/import/utils';

interface SolidTone {
  variant: 'solid';
  color: 'accent' | 'neutral';
}

interface OutlinedTone {
  variant: 'outlined';
  color: 'neutral';
}

interface Chip {
  label: string;
  tone: SolidTone | OutlinedTone;
}

// 시안 칩: 정리 전 회색 · 정리 중 하늘색 · 정리 실패 빨강.
// ContentBadge 에 빨강 바탕이 없어 정리 실패는 빨강 테두리(Outlined · Neutral)로 그린다
const CHIP: Record<ImportChip, Chip> = {
  PENDING: { label: '정리 전', tone: { variant: 'solid', color: 'neutral' } },
  PROCESSING: {
    label: '정리 중',
    tone: { variant: 'solid', color: 'accent' },
  },
  FAILED: {
    label: '정리 실패',
    tone: { variant: 'outlined', color: 'neutral' },
  },
};

interface ImportCardProps {
  card: ImportCardData;
  /** 정리 시작 시점("3분 전")을 셀 지금 시각 — 화면이 넘긴다 */
  now: number;
  /** [다시 정리]를 누르면 — 화면이 I-3 을 부른다 */
  onRetry: () => void;
}

export function ImportCard({ card, now, onRetry }: ImportCardProps) {
  const chip = card.chip === null ? null : CHIP[card.chip];
  const row = cardStatusRow(card);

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
          <ContentBadge size="xsmall" {...chip.tone}>
            {chip.label}
          </ContentBadge>
        )}
      </div>
      {row !== null && <StatusRow row={row} onRetry={onRetry} />}
    </div>
  );
}

interface StatusRowProps {
  row: CardStatusRow;
  onRetry: () => void;
}

function StatusRow({ row, onRetry }: StatusRowProps) {
  return (
    <div className="flex items-center gap-8 border-t border-gray-150 pt-6">
      {row.kind === 'reclassifying' && <LoadingIndicator />}
      <p className="min-w-0 flex-1 typo-caption-1-regular text-gray-500">
        {row.message}
      </p>
      {row.kind === 'failed' && row.retry !== 'hidden' && (
        <TextButton
          color="assistive"
          disabled={row.retry === 'disabled'}
          onClick={onRetry}
        >
          다시 정리
        </TextButton>
      )}
    </div>
  );
}

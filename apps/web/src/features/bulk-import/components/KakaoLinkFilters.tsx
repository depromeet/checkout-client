'use client';

/** 카카오톡의 보낸 사람 · 기간 필터 (시안 4865:30229) */
import { SegmentedControl } from '@/components/segmented-control/SegmentedControl';
import { SegmentedControlItem } from '@/components/segmented-control/SegmentedControlItem';
import { LinkFilterField } from '@/features/bulk-import/components/LinkFilterField';
import type { PeriodFilter, SenderFilter } from '@/features/bulk-import/utils';

const PERIODS: { value: PeriodFilter; label: string }[] = [
  { value: '1month', label: '1개월' },
  { value: '3months', label: '3개월' },
  { value: '1year', label: '1년' },
  { value: 'all', label: '전체' },
];

interface KakaoLinkFiltersProps {
  /** 로그인한 이름과 같은 보낸 사람이 없으면 보낸 사람 필터를 숨긴다 */
  hasSender: boolean;
  sender: SenderFilter;
  onSenderChange: (sender: SenderFilter) => void;
  period: PeriodFilter;
  onPeriodChange: (period: PeriodFilter) => void;
}

export function KakaoLinkFilters({
  hasSender,
  sender,
  onSenderChange,
  period,
  onPeriodChange,
}: KakaoLinkFiltersProps) {
  const handlePeriodChange = (value: string) => {
    const next = PERIODS.find((option) => option.value === value);
    if (next !== undefined) onPeriodChange(next.value);
  };

  return (
    <>
      {hasSender && (
        <LinkFilterField label="보낸 사람">
          <SegmentedControl
            aria-label="보낸 사람"
            value={sender}
            onValueChange={(value) =>
              onSenderChange(value === 'mine' ? 'mine' : 'all')
            }
          >
            <SegmentedControlItem value="all">전체</SegmentedControlItem>
            <SegmentedControlItem value="mine">
              내가 보낸 링크만
            </SegmentedControlItem>
          </SegmentedControl>
        </LinkFilterField>
      )}
      <LinkFilterField label="기간 (최근)">
        <SegmentedControl
          aria-label="기간 (최근)"
          value={period}
          onValueChange={handlePeriodChange}
        >
          {PERIODS.map(({ value, label }) => (
            <SegmentedControlItem key={value} value={value}>
              {label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </LinkFilterField>
    </>
  );
}

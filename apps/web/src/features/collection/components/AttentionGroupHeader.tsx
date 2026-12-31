import { InfoIcon } from '@/components/icons/InfoIcon';
import { ATTENTION_REASON, formatCount } from '@/features/collection/utils';
import type { AttentionGroup } from '@/lib/api/get-attention-items.schema';

interface AttentionGroupHeaderProps {
  group: AttentionGroup;
  count: number;
  /** 안내 아이콘을 눌렀다 — 화면이 까닭을 적은 창을 띄운다(`AttentionReasonSheet`) */
  onReasonOpen: () => void;
}

const TITLE: Record<AttentionGroup, string> = {
  RETRY: '정리하지 못했어요',
  MEMO: '메모가 필요해요',
};

/** 확인이 필요한 정보 묶음의 제목 줄 — 이름 · 개수 · 안내 아이콘 (PRD 4-1, 시안 5804:26962) */
export function AttentionGroupHeader({
  group,
  count,
  onReasonOpen,
}: AttentionGroupHeaderProps) {
  return (
    <div className="flex items-center gap-6">
      <h2 className="flex items-center gap-6 typo-headline-1-bold text-gray-850">
        {TITLE[group]}{' '}
        <span className="typo-body-1-normal-bold text-primary-500">
          {formatCount(count)}
        </span>
      </h2>
      {/* 누를 자리를 넓히되 아이콘 자리는 그대로 — 안쪽 여백만큼 바깥으로 뺀다 */}
      <button
        type="button"
        aria-label={ATTENTION_REASON[group].title}
        aria-haspopup="dialog"
        onClick={onReasonOpen}
        className="-m-10 rounded-8 p-10 text-gray-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-900"
      >
        <InfoIcon className="size-dimension-16" />
      </button>
    </div>
  );
}

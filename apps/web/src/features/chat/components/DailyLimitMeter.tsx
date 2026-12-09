/**
 * ⋯ 메뉴 안 하루 질문 한도 (CHAT-07, 시안 2798:19889) — 위아래 8 · 사이 10. 제목 `Body 1 Normal/Bold` gray-900 · 설명 `Label 2/Regular` gray-400 ·
 * 막대(높이 8, 모서리 끝까지, 바닥 gray-100 · 채움 `primary/normal`) · 사이 16 · "5/30" `Label 2/Medium` gray-400.
 */
import type { DailyLimit } from '@/features/chat/api/chat-message.schema';
import { CHAT_COPY } from '@/features/chat/chat-copy';

type DailyLimitMeterProps = Pick<DailyLimit, 'used' | 'limit'>;

export function DailyLimitMeter({ used, limit }: DailyLimitMeterProps) {
  const ratio = limit > 0 ? Math.min(used / limit, 1) : 1;

  return (
    // 좌우 16 은 메뉴 칸(`MenuItem`)과 왼쪽을 맞춘다
    <div className="flex flex-col gap-10 px-16 py-8">
      <div className="flex flex-col gap-4">
        <p className="typo-body-1-normal-bold text-gray-900">
          {CHAT_COPY.dailyLimitTitle}
        </p>
        <p className="typo-label-2-regular text-gray-400">
          {CHAT_COPY.dailyLimitDescription}
        </p>
      </div>
      <div className="flex items-center gap-16">
        <div
          role="progressbar"
          aria-label={CHAT_COPY.dailyLimitTitle}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={used}
          className="h-8 flex-1 overflow-hidden rounded-full bg-gray-100"
        >
          <div
            className="h-full rounded-full bg-primary-500"
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
        <span className="typo-label-2-medium text-gray-400">
          {`${used}/${limit}`}
        </span>
      </div>
    </div>
  );
}

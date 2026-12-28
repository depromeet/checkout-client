/**
 * 이번 주 저장 한도의 한 줄 — 아이콘 칸(40 · 모서리 12 · `gray/0`) · 이름 · "N개 남음" · 막대(높이 8).
 * 막대는 남은 만큼 채운다. 다 쓰면 "0개 남음"을 `gray/200` 으로 보이고 막대를 비운다(시안 6056:33379).
 * 남은 개수는 글자로 있어 막대는 화면 낭독기에 숨긴다.
 */
import type { ComponentType } from 'react';

import type { IconProps } from '@/components/icons/SvgIcon';
import type { ItemDailyLimit } from '@/lib/api/import-card.schema';
import { cn } from '@/lib/cn';
import { remainingCount } from '@/lib/query/utils';

interface SaveLimitRowProps {
  icon: ComponentType<IconProps>;
  label: string;
  limit: ItemDailyLimit;
}

export function SaveLimitRow({ icon: Icon, label, limit }: SaveLimitRowProps) {
  const remaining = remainingCount(limit);
  const ratio = remaining > 0 ? remaining / limit.limit : 0;

  return (
    <li className="flex items-center gap-16 py-8">
      <span className="flex size-dimension-40 shrink-0 items-center justify-center rounded-12 bg-gray-0 text-gray-400">
        <Icon className="size-dimension-20" />
      </span>
      <div className="flex flex-1 flex-col gap-6 pb-4">
        <div className="flex items-center justify-between gap-16">
          <span className="typo-body-1-normal-medium text-gray-800">
            {label}
          </span>
          <span
            className={cn(
              'typo-label-1-normal-bold',
              remaining > 0 ? 'text-gray-700' : 'text-gray-200',
            )}
          >
            {`${remaining}개 남음`}
          </span>
        </div>
        <div
          aria-hidden="true"
          className="h-8 overflow-hidden rounded-full bg-gray-50"
        >
          <div
            className="h-full rounded-full bg-primary-500"
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
      </div>
    </li>
  );
}

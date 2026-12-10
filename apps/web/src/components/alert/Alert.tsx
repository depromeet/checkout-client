/**
 * 시안 `alert` Property 1=Secondary — 입력창 위 · 목록 위에 남는 안내 상자 (동의 철회 챗봇 3009:21700 · 가져오기 2912:18565).
 * 안쪽 위 12 · 좌우 16 · 아래 16 · 사이 6 · 모서리 12 · 바탕 secondary-50. 첫 줄은 info 채운 아이콘 20(위 2) · 사이 8 · 글 `Body 2 Reading/Medium` gray-600,
 * 아래 줄 오른쪽에 버튼(`action`, 시안 Button Small · Action).
 */
import type { ReactNode } from 'react';

import { InfoIcon } from '@/components/icons/InfoIcon';

interface AlertProps {
  /** 안내 문구 */
  children: ReactNode;
  /** 아래 줄 오른쪽 버튼 */
  action: ReactNode;
}

export function Alert({ children, action }: AlertProps) {
  return (
    <div className="flex flex-col items-end gap-6 rounded-12 bg-secondary-50 px-16 pt-12 pb-16">
      <p className="flex w-full gap-8 typo-body-2-reading-medium text-gray-600">
        <InfoIcon
          fill
          className="mt-2 size-dimension-20 shrink-0 text-secondary-500"
        />
        {children}
      </p>
      {action}
    </div>
  );
}

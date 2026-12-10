'use client';

/**
 * 링크 담기 제목 줄 오른쪽 '남은 횟수 N/20' — 1~3개 남거나 다 쓰면 `primary/500`, 그 밖에는 `gray/500` (시안 `Body 2 Normal/Regular`).
 * 기본 색은 시안 gray/400 이 대비가 모자라 디자인 파트 답변으로 gray/500 으로 바꿨다(C-43).
 * 한도를 아직 받지 못했으면 그리지 않는다. 가져오기 담기 영역과 챗봇 [첫 링크 담기] 시트가 같이 쓴다.
 */
import { useQuery } from '@tanstack/react-query';

import { saveLimitStatus } from '@/features/import/utils';
import { cn } from '@/lib/cn';
import { itemQueries } from '@/lib/query/item-queries';

export function SaveLimitLabel() {
  // 한도를 못 받아도 담기는 쓸 수 있어 경계로 감싸지 않는다(C-17 예외, `SaveLinkForm` 과 같은 캐시)
  const limits = useQuery(itemQueries.limits());
  if (limits.data === undefined) return null;

  const status = saveLimitStatus(limits.data.save);
  return (
    <span
      className={cn(
        'typo-body-2-normal-regular',
        status.emphasized ? 'text-primary-500' : 'text-gray-500',
      )}
    >
      {status.label}
    </span>
  );
}

'use client';

/**
 * 담기 시트 제목 줄 오른쪽 "남은 개수 N"(시안 `Body 2 Normal/Medium`) — 1~3개 남거나 다 쓰면 `primary/500`, 그 밖에는 `gray/500`.
 * 기본 색은 시안 gray/400 이 대비가 모자라 디자인 파트 답변으로 gray/500 으로 바꿨다.
 * 한도를 아직 받지 못했으면 그리지 않는다.
 * 이미지로 담기 시트는 이미지 한도(`target="image"`)를 본다 — 서버가 아직 종류별 한도를 주지 않으면 그리지 않는다.
 */
import { useQuery } from '@tanstack/react-query';

import { saveCountLabel, saveLimitStatus } from '@/features/import/utils';
import { cn } from '@/lib/cn';
import { itemQueries } from '@/lib/query/item-queries';

interface SaveLimitLabelProps {
  /** 어느 한도를 보일지 */
  target?: 'link' | 'image';
}

export function SaveLimitLabel({ target = 'link' }: SaveLimitLabelProps) {
  // 한도를 못 받아도 담기는 쓸 수 있어 경계로 감싸지 않는다(C-17 예외, `SaveLinkForm` 과 같은 캐시)
  const limits = useQuery(itemQueries.limits());
  if (limits.data === undefined) return null;

  const { save, saveByType } = limits.data;
  const imageLimit = saveByType === null ? null : saveByType.image;
  const limit = target === 'image' ? imageLimit : save;
  if (limit === null) return null;

  const { emphasized } = saveLimitStatus(limit);
  return (
    <span
      className={cn(
        'typo-body-2-normal-medium',
        emphasized ? 'text-primary-500' : 'text-gray-500',
      )}
    >
      {saveCountLabel(limit)}
    </span>
  );
}

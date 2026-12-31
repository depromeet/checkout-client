'use client';

import { useState } from 'react';

import { formatCount } from '@/features/collection/utils';
import { cn } from '@/lib/cn';

interface AttentionHeadingProps {
  /** 두 묶음을 더한 개수 */
  count: number;
}

/**
 * "확인이 필요한 정보" 목록의 제목 (PRD 4-1, 시안 5804:26960).
 * 개수가 바뀌면 새 숫자가 아래에서 올라온다 (시안 모션 6889:12970). 처음 보이는 개수는 움직이지 않는다
 */
export function AttentionHeading({ count }: AttentionHeadingProps) {
  const [firstCount] = useState(count);

  return (
    <h1 className="px-20 pt-24 typo-heading-1-bold text-gray-850">
      <span className="block">확인이 필요한 정보가</span>{' '}
      <span className="block">
        <span className="text-primary-500">
          <span
            key={count}
            // 글 흐름은 그대로 두고 자리만 옮긴다 — 칸을 따로 만들면(inline-block) 제목이 "2 개"로 띄어 읽힌다
            className={cn(
              'relative top-0 transition-[top,opacity] duration-180 ease-[cubic-bezier(.25,.65,.3,1)] motion-reduce:transition-none',
              count !== firstCount && 'starting:top-6 starting:opacity-0',
            )}
          >
            {formatCount(count)}
          </span>
          개
        </span>{' '}
        있어요
      </span>
    </h1>
  );
}

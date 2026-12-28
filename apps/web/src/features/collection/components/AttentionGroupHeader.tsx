'use client';

import { type ReactNode, useState } from 'react';

import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { InfoIcon } from '@/components/icons/InfoIcon';
import { formatCount } from '@/features/collection/utils';

interface AttentionGroupHeaderProps {
  title: string;
  count: number;
  /** 안내 아이콘을 누르면 뜨는 창의 제목 — 아이콘 버튼의 이름이기도 하다 */
  reasonTitle: string;
  /** 창의 설명 */
  children: ReactNode;
}

/** 확인이 필요한 정보 묶음의 제목 줄 — 이름 · 개수 · 안내 아이콘 (PRD 4-1, 시안 5804:26962) */
export function AttentionGroupHeader({
  title,
  count,
  reasonTitle,
  children,
}: AttentionGroupHeaderProps) {
  const [isReasonOpen, setIsReasonOpen] = useState(false);

  return (
    <div className="flex items-center gap-6">
      <h2 className="flex items-center gap-6 typo-headline-1-bold text-gray-850">
        {title}{' '}
        <span className="typo-body-1-normal-bold text-primary-500">
          {formatCount(count)}
        </span>
      </h2>
      {/* 누를 자리를 넓히되 아이콘 자리는 그대로 — 안쪽 여백만큼 바깥으로 뺀다 */}
      <button
        type="button"
        aria-label={reasonTitle}
        aria-haspopup="dialog"
        onClick={() => setIsReasonOpen(true)}
        className="-m-10 rounded-8 p-10 text-gray-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-900"
      >
        <InfoIcon className="size-dimension-16" />
      </button>
      <Dialog
        open={isReasonOpen}
        onOpenChange={setIsReasonOpen}
        title={reasonTitle}
        actions={
          <Button size="medium" onClick={() => setIsReasonOpen(false)}>
            확인
          </Button>
        }
      >
        {children}
      </Dialog>
    </div>
  );
}

'use client';

/**
 * 한 번에 담기에서 새로 담은 것이 없을 때의 안내 — 못 담음 · 모두 이미 담음.
 * 화면을 떠나면 결과를 지운다 — 이미 본 실패를 컬렉션 배너가 다시 알리지 않는다
 */
import { type ReactNode, useEffect, useRef } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { Cta } from '@/components/cta/Cta';
import { clearImagesSaving } from '@/features/import/import-queries';

interface ImportBatchNoticeProps {
  title: string;
  description: string;
  /** 화면 아래 버튼 */
  action: ReactNode;
}

export function ImportBatchNotice({
  title,
  description,
  action,
}: ImportBatchNoticeProps) {
  const queryClient = useQueryClient();
  const clearTimerRef = useRef<number | undefined>(undefined);

  // 버튼 · 기기 뒤로 가기 어느 쪽으로 떠나도 지우려고 정리 함수에서 한다.
  // 엄격 모드는 효과를 껐다 바로 다시 켜므로 한 박자 미루고, 다시 켜지면 취소한다
  useEffect(() => {
    window.clearTimeout(clearTimerRef.current);
    return () => {
      clearTimerRef.current = window.setTimeout(() =>
        clearImagesSaving(queryClient),
      );
    };
  }, [queryClient]);

  return (
    <>
      <div role="status" className="flex flex-1 flex-col gap-12 px-20 py-24">
        <h2 className="typo-heading-1-bold text-gray-850">{title}</h2>
        <p className="typo-body-1-normal-medium text-gray-400">{description}</p>
      </div>
      <Cta safeArea data-bottom-bar className="sticky bottom-0">
        {action}
      </Cta>
    </>
  );
}

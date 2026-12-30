'use client';

import Image from 'next/image';
import { useState } from 'react';

import emptyFolder from '@/assets/collection/insight-empty-folder.svg';
import { Button } from '@/components/button/Button';
import { Toast } from '@/components/toast/Toast';
import { useRetryInsight } from '@/features/collection/collection-queries';
import { CollectionFloatingToast } from '@/features/collection/components/CollectionFloatingToast';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

interface InsightLoadErrorProps {
  /** 다시 받았다 — 부르는 쪽이 경계를 풀어 인사이트를 그린다 */
  onLoaded: () => void;
}

/**
 * 인사이트만 불러오지 못했을 때 (INSIGHT-07, 시안 6876:27899). 현황과 진열대는 그대로 쓴다.
 * [다시 불러오기]는 이 화면을 둔 채 인사이트만 다시 받는다 — 또 실패하면 토스트로 알리고 화면은 그대로다 (디자인 답변 12/30).
 * ⚠️ 받는 동안의 버튼 모양은 시안에 없어 상세의 [다시 정리하기]처럼 로딩 표시로 바꾼다
 */
export function InsightLoadError({ onLoaded }: InsightLoadErrorProps) {
  const retryInsight = useRetryInsight();
  // 또 실패할 때마다 토스트를 처음부터 다시 띄우도록 차례를 쥔다. 0 이면 띄우지 않는다
  const [toastTurn, setToastTurn] = useState(0);
  // 다른 화면에 갔다 돌아오면 떠 있던 토스트는 닫혀 있다(#170)
  useCloseOnHide(() => setToastTurn(0));

  const handleRetry = () => {
    retryInsight.mutate(undefined, {
      onSuccess: onLoaded,
      onError: () => setToastTurn((turn) => turn + 1),
    });
  };

  return (
    <>
      {/* ⚠️ C-56 예외: 인사이트 자리 높이 180px(시안 5804:26569) · 문구와 버튼 사이 10px · 버튼 폭 104px(로딩으로 바뀌어도 그대로) · 폴더 오른쪽 26px */}
      <div className="relative h-[180px] overflow-hidden px-20 pt-12">
        <p role="alert" className="typo-headline-1-bold text-gray-900">
          <span className="block">인사이트를</span>{' '}
          <span className="block">불러오지 못했어요</span>
        </p>
        <Button
          variant="outlined"
          size="small"
          aria-busy={retryInsight.isPending}
          aria-label={retryInsight.isPending ? '불러오는 중' : undefined}
          onClick={handleRetry}
          className="mt-[10px] w-[104px]"
        >
          {retryInsight.isPending ? (
            <span
              aria-hidden="true"
              className="size-dimension-16 animate-spin rounded-full border-2 border-gray-700 border-l-transparent motion-reduce:animate-none"
            />
          ) : (
            '다시 불러오기'
          )}
        </Button>
        <Image
          src={emptyFolder}
          alt=""
          width={150}
          height={88}
          className="absolute right-[26px] bottom-0"
        />
      </div>
      {toastTurn > 0 && (
        <CollectionFloatingToast key={toastTurn} onDone={() => setToastTurn(0)}>
          <Toast status="negative">잠시 후 다시 시도해 주세요.</Toast>
        </CollectionFloatingToast>
      )}
    </>
  );
}

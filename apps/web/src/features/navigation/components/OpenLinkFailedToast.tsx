'use client';

/**
 * 앱이 바깥 링크(원문 · 고객센터 폼 · 다른 앱)를 열지 못했을 때의 안내(PRD COMMON-06, #436).
 * 링크는 앱 셸이 열어 웹은 결과를 모른다 — 셸이 알려 주면(`OPEN_LINK_FAILED`) 띄운다. 브라우저에서는 알림이 오지 않는다.
 * 어느 화면에서든 받게 루트 레이아웃에 둔다.
 */
import { useEffect, useState } from 'react';

import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import { subscribeAppMessages } from '@/lib/app-bridge';

export function OpenLinkFailedToast() {
  // 띄운 차례 — 이어서 또 실패하면 처음부터 다시 띄운다
  const [turn, setTurn] = useState(0);
  const [isShown, setIsShown] = useState(false);

  useEffect(
    () =>
      subscribeAppMessages((message) => {
        if (message.type !== 'OPEN_LINK_FAILED') return;
        setTurn((prev) => prev + 1);
        setIsShown(true);
      }),
    [],
  );

  if (!isShown) return null;
  return (
    <FloatingToast key={turn} onDone={() => setIsShown(false)}>
      <Toast status="negative">
        링크를 열 수 없어요. 잠시 후 다시 시도해 주세요.
      </Toast>
    </FloatingToast>
  );
}

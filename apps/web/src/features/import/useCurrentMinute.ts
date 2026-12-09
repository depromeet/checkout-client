'use client';

import { useSyncExternalStore } from 'react';

const MINUTE_MS = 60_000;

// 분 단위로 내린 값 — 같은 분 안에서는 같은 값이라 다시 그리지 않는다
function getSnapshot() {
  return Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;
}

function subscribe(onMinuteChange: () => void) {
  let timer: number;
  // 다음 분 경계까지 기다렸다가 다시 잡는다 — 연 시각부터 60초마다 돌면 분이 바뀐 뒤 최대 1분 가까이 늦는다
  const schedule = () => {
    timer = window.setTimeout(
      () => {
        onMinuteChange();
        schedule();
      },
      MINUTE_MS - (Date.now() % MINUTE_MS),
    );
  };
  schedule();
  document.addEventListener('visibilitychange', onMinuteChange);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onMinuteChange);
  };
}

/** 브라우저에서 그리는 가져오기 목록에서 지금 시각을 1분마다 갱신한다 — "N분 전" 표시용 */
export function useCurrentMinute() {
  return useSyncExternalStore(subscribe, getSnapshot);
}

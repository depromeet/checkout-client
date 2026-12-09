'use client';

import { useSyncExternalStore } from 'react';

import { startOfKoreaDay, startOfNextKoreaDay } from '@/lib/korea-date';

function getSnapshot() {
  return startOfKoreaDay(new Date());
}

function subscribe(onDayChange: () => void) {
  let timer: number;

  const schedule = () => {
    const now = Date.now();
    timer = window.setTimeout(
      handleClockChange,
      startOfNextKoreaDay(new Date(now)) - now,
    );
  };

  function handleClockChange() {
    window.clearTimeout(timer);
    onDayChange();
    schedule();
  }

  schedule();
  window.addEventListener('focus', handleClockChange);
  document.addEventListener('visibilitychange', handleClockChange);
  return () => {
    window.clearTimeout(timer);
    window.removeEventListener('focus', handleClockChange);
    document.removeEventListener('visibilitychange', handleClockChange);
  };
}

/** 브라우저에서 그리는 컬렉션 화면에서 한국 자정(결정 기록 0017)에 날짜를 갱신한다. */
export function useKoreaCalendarDay() {
  return new Date(useSyncExternalStore(subscribe, getSnapshot));
}

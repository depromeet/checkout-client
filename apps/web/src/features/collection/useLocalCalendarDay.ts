'use client';

import { useSyncExternalStore } from 'react';

function getSnapshot() {
  return new Date().setHours(0, 0, 0, 0);
}

function subscribe(onDayChange: () => void) {
  let timer: number;

  const schedule = () => {
    const now = new Date();
    const nextMidnight = new Date(now).setHours(24, 0, 0, 0);
    timer = window.setTimeout(handleClockChange, nextMidnight - now.getTime());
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

/** 브라우저에서 그리는 컬렉션 화면에서 자정에 날짜를 갱신한다. */
export function useLocalCalendarDay() {
  return new Date(useSyncExternalStore(subscribe, getSnapshot));
}

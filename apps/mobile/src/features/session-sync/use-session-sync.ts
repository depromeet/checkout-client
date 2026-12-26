import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { syncAppSession } from '@/features/session-sync/sync-app-session';
import {
  isLoginCallback,
  isPageShown,
  toSyncReason,
} from '@/features/session-sync/utils';
import { WEB_URL } from '@/lib/config';

interface WebViewMove {
  url: string;
  loading: boolean;
}

/**
 * 웹뷰의 이동을 앱 전용 세션에 잇는다 — 셸이 이미 보는 것(주소 · 앱이 앞으로 옴)만으로 웹 로그인을 알아채, 새 브리지 메시지가 필요 없다(결정 기록 0025).
 * - `noteRequest(url)`: 웹뷰가 맨 위 문서를 열려고 할 때. Android 는 폼 전송(애플 로그인의 콜백)을 묻지 않아 모르고 지나간다 —
 *   앞 세션은 로그인 화면이 떴을 때 이미 끝냈으므로, 다음 화면이 뜨면 새로 받는다
 * - `noteSignal(kind, { url, loading })`: 웹뷰가 `onLoad` · `onNavigationStateChange` 를 부를 때 — 어느 것을 볼지는 `isPageShown` 이 고른다
 */
export function useSessionSync() {
  const isFirstPageRef = useRef(true);
  const isAfterLoginRef = useRef(false);

  // 앱을 다시 열면 한 번 더 맞춘다 — 세션이 없으면 다시 받고, 액세스 토큰이 만료됐으면 재발급해 본다.
  // 켤 때는 첫 화면이 뜬 뒤 `noteSignal` 이 맞춘다 — 웹뷰가 생기기 전에 쿠키를 읽지 않게
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || isFirstPageRef.current) return;
      void syncAppSession('opened');
    });
    return () => subscription.remove();
  }, []);

  function noteRequest(url: string) {
    if (isLoginCallback(url, WEB_URL.origin)) isAfterLoginRef.current = true;
  }

  function noteSignal(kind: 'load' | 'move', { url, loading }: WebViewMove) {
    if (!isPageShown({ platform: Platform.OS, kind, loading })) return;
    const reason = toSyncReason(
      {
        url,
        isFirstPage: isFirstPageRef.current,
        isAfterLogin: isAfterLoginRef.current,
      },
      WEB_URL.origin,
    );
    if (reason === null) return;
    isFirstPageRef.current = false;
    isAfterLoginRef.current = false;
    void syncAppSession(reason);
  }

  return { noteRequest, noteSignal };
}

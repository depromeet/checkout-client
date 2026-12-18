import { useMutation } from '@tanstack/react-query';

import { ApiError } from '@/lib/api/api-error';
import { clearSession } from '@/lib/api/session';
import { sendToApp } from '@/lib/app-bridge';

// 인증 뮤테이션 훅 — 브라우저에서 부르는 것만. 서버 API 호출(auth-api.ts)은 Next 서버 라우트가 부른다.

/**
 * 로그아웃 — 이 기기의 로그인을 지운다(리프레시 쿠키 · 액세스 토큰). 화면은 옮기지 않는다 — 부르는 쪽이 `onSuccess` 에서 로그인 화면으로 보낸다.
 * 실패는 `ApiError` 다(clearSession 이 바꿔 던진다) — 부른 화면이 `error` 로 알린다(C-25).
 * 앱 웹뷰면 앱에도 알린다 — 앱이 따로 든 세션(공유 저장)도 끊어야 한다(결정 기록 0020).
 * 라우트가 답한 실패(서버 호출 실패)도 알린다 — 라우트가 쿠키를 이미 지워 웹은 로그아웃됐다.
 * 출처 거절(`AUTH_FORBIDDEN_ORIGIN`, `server/responses.ts`)은 쿠키를 지우기 전에 돌아가 알리지 않는다.
 * 라우트에 못 닿은 실패(네트워크 · 시간 초과)는 웹 로그인이 남아 있을 수 있어 알리지 않는다.
 */
export function useLogout() {
  return useMutation({
    mutationFn: clearSession,
    onSuccess: () => sendToApp({ type: 'LOGOUT' }),
    onError: (error) => {
      if (
        error instanceof ApiError &&
        error.kind === 'http' &&
        error.code !== 'AUTH_FORBIDDEN_ORIGIN'
      )
        sendToApp({ type: 'LOGOUT' });
    },
  });
}

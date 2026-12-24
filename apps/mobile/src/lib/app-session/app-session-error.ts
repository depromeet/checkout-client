/** - `missing`: 키체인에 앱 세션이 없다(아직 받지 않았거나 지워졌다)
 * - `rejected`: 서버가 세션을 거절했다(만료 · 로그아웃 · 탈취로 지워짐 · 탈퇴) — 키체인도 비웠다 */
export type AppSessionEndReason = 'missing' | 'rejected';

/**
 * 앱 세션으로 서버를 부를 수 없다 — 앱을 열어 세션을 다시 받아야 한다.
 * 확장 화면은 이 오류일 때만 "앱에서 로그인" 안내를 보인다. 상태 코드(401)로 짐작하지 않는 이유:
 * 재발급이 연결 끊김으로 실패한 것은 세션이 끝난 게 아니라서 세션을 지우지 않고 저장 실패로 보여야 한다.
 */
export class AppSessionEndedError extends Error {
  readonly reason: AppSessionEndReason;

  constructor(reason: AppSessionEndReason) {
    super(`앱 세션을 쓸 수 없음: ${reason}`);
    this.name = 'AppSessionEndedError';
    this.reason = reason;
  }
}

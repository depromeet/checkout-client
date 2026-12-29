const MOBILE_USER_AGENT = /Android|iPhone|iPad|iPod/i;

/**
 * 휴대폰 · 태블릿인가 — PC 에서만 되는 기능을 끌 때 쓴다.
 * iPad 사파리는 자기를 맥이라고 알려(데스크톱 사이트 기본) 손가락 입력이 있는 맥이면 iPad 로 본다 — 맥에는 터치 화면이 없다.
 */
export function isMobileDevice({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): boolean {
  if (MOBILE_USER_AGENT.test(userAgent)) return true;
  return userAgent.includes('Macintosh') && maxTouchPoints > 1;
}

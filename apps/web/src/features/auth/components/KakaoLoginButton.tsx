/**
 * 카카오 로그인 버튼 — 시안 로그인 화면(`5945:11754`)의 `Social Login / Property 1=Kakao`.
 * 이 화면에서만 쓰는 브랜드 버튼이고 인증 라우트로 가는 링크(`<a>`)라 공용 `Button`(`<button>` 만, 노랑 변형 없음)을 쓰지 않는다.
 * 크기는 시안대로 높이 56 · 모서리 12 · 칸 사이 8, 글자는 18 SemiBold · gray/900.
 * 좌우 여백 40(시안 45)과 줄 높이 26(시안 27)은 시안과 다르지만, 버튼 크기가 고정이고 내용이 가운데라 보이는 모양은 같다.
 * 글자와 말풍선이 18 인 것은 글자가 더 큰 애플 공식 버튼과 나란히 놓여서다.
 * 문구는 시안 "카카오 로그인" — PRD COMMON-01 의 12/3 "카카오로 시작하기" 뒤에 나온 시안을 따른다(12/10, 기획에 PRD 수정 요청).
 * 글자 앞 말풍선(18×18 · gray/900)은 시안 버튼 안에 바로 그린 벡터라 디자인 시스템 `Icon/` 세트(`components/icons`)가 아니다 —
 * 이 버튼에서만 쓰여 같은 폴더 `KakaoBubble` 에 둔다(C-06 · C-13).
 * 앱 웹뷰(새 셸)에서는 링크로 가지 않고 카카오 JS SDK 로 카카오톡 로그인을 시작한다(결정 기록 0024). 시작하지 못하면 링크 주소로 간다.
 */
import { type ComponentProps, type MouseEvent, useRef } from 'react';

import { KakaoBubble } from '@/features/auth/components/KakaoBubble';
import { startKakaoTalkLogin } from '@/features/auth/kakao-talk-login';
import {
  canUseKakaoTalkLogin,
  opensElsewhere,
  toKakaoLoginPath,
} from '@/features/auth/utils';
import { clearAccessToken } from '@/lib/api/access-token';
import { cn } from '@/lib/cn';

interface KakaoLoginButtonProps extends Omit<
  ComponentProps<'a'>,
  'children' | 'href' | 'onClick'
> {
  /** 로그인 뒤 갈 곳 */
  next: string;
  /** 카카오 계정 화면으로 떠난다 */
  onLeave: () => void;
  /** 카카오톡 로그인을 준비한다(눌러서 시작 값 · SDK 를 받는다) — 끝나면 `onStart` 나 `onStartFail` 을 부른다 */
  onPrepare: () => void;
  /** 카카오톡 로그인을 시작했다(SDK 를 불렀다) */
  onStart: () => void;
  /** 카카오톡 로그인을 시작하지 못했다 — 이어서 카카오 계정 화면으로 떠난다(`onLeave`) */
  onStartFail: () => void;
  /** 카카오톡 로그인에서 코드를 받았다 */
  onAuthorized: () => void;
}

export function KakaoLoginButton({
  next,
  onLeave,
  onPrepare,
  onStart,
  onStartFail,
  onAuthorized,
  className,
  ...props
}: KakaoLoginButtonProps) {
  const href = toKakaoLoginPath(next);
  // 카카오톡 로그인을 시작하는 중(값 받기 · SDK 불러오기)인가 — 그사이 또 누르면 state 쿠키를 덮어써 앞 흐름의 코드가 콜백에서 거절된다.
  // 그리는 데 쓰지 않아 state 가 아니라 ref 다
  const isStartingRef = useRef(false);

  // 누르는 순간 남아 있던 액세스 토큰을 지운다 — 다른 계정으로 로그인해도 앞 계정의 토큰이 쓰이지 않게.
  // 앱 웹뷰(새 셸)면 링크 이동을 멈추고 카카오톡 로그인을 시작한다. 시작하지 못하면 링크 주소(카카오 계정 화면)로 간다
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    clearAccessToken();
    if (!canUseKakaoTalkLogin(window.navigator.userAgent)) {
      if (!opensElsewhere(event)) onLeave();
      return;
    }
    event.preventDefault();
    if (isStartingRef.current) return;
    isStartingRef.current = true;
    onPrepare();
    startKakaoTalkLogin(next, onAuthorized)
      .then(onStart)
      .catch(() => {
        onStartFail();
        onLeave();
        window.location.assign(href);
      })
      .finally(() => {
        isStartingRef.current = false;
      });
  }

  return (
    // 라우트 핸들러로 가는 이동이라 <Link>(미리 가져오기 · 화면 안 이동)가 아니라 <a> 다.
    // 누를 때 할 일은 위 핸들러뿐이라 onClick 을 받지 않는다
    <a
      href={href}
      className={cn(
        // ⚠️ C-56 예외: 시안 바탕 #fee500(카카오 브랜드 노랑)은 변수가 붙어 있지 않고 토큰 파일에도 없어 시안 값 그대로 쓴다 — 토큰이 생기면 바꾼다
        'inline-flex h-dimension-56 items-center justify-center gap-8 rounded-12 bg-[#fee500] px-40 typo-headline-1-bold text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900',
        className,
      )}
      onClick={handleClick}
      {...props}
    >
      <KakaoBubble />
      카카오 로그인
    </a>
  );
}

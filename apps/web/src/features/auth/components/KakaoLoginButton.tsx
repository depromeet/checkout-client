/**
 * 카카오 로그인 버튼 — 시안 로그인 화면(`3015:120202`)의 `Social Login / Property 1=Kakao`.
 * 이 화면에서만 쓰는 브랜드 버튼이고 인증 라우트로 가는 링크(`<a>`)라 공용 `Button`(`<button>` 만, 노랑 변형 없음)을 쓰지 않는다.
 * 크기는 시안대로 높이 56 · 모서리 12 · 좌우 40 · 칸 사이 8, 글자는 Body 1 Normal/Bold · gray/900.
 * 글자 앞 말풍선(16×16 · gray/900)은 시안 버튼 안에 바로 그린 벡터라 디자인 시스템 `Icon/` 세트(`components/icons`)가 아니다 —
 * 이 버튼에서만 쓰여 여기 둔다(C-06).
 */
import type { ComponentProps } from 'react';

import { SvgIcon } from '@/components/icons/SvgIcon';
import { clearAccessToken } from '@/lib/api/access-token';
import { cn } from '@/lib/cn';

interface KakaoLoginButtonProps extends Omit<
  ComponentProps<'a'>,
  'children' | 'href' | 'onClick'
> {
  /** 카카오 로그인을 시작하는 인증 라우트 주소 */
  href: string;
}

export function KakaoLoginButton({
  href,
  className,
  ...props
}: KakaoLoginButtonProps) {
  return (
    // 라우트 핸들러로 가는 이동이라 <Link>(미리 가져오기 · 화면 안 이동)가 아니라 <a> 다.
    // 누르는 순간 남아 있던 액세스 토큰을 지운다 — 다른 계정으로 로그인해도 앞 계정의 토큰이 쓰이지 않게.
    // 누를 때 할 일은 이것뿐이라 onClick 을 받지 않는다
    <a
      href={href}
      className={cn(
        // ⚠️ C-56 예외: 시안 바탕 #fee500(카카오 브랜드 노랑)은 변수가 붙어 있지 않고 토큰 파일에도 없어 시안 값 그대로 쓴다 — 토큰이 생기면 바꾼다
        'inline-flex h-dimension-56 items-center justify-center gap-8 rounded-12 bg-[#fee500] px-40 typo-body-1-normal-bold text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900',
        className,
      )}
      onClick={clearAccessToken}
      {...props}
    >
      <KakaoBubble />
      카카오로 시작하기
    </a>
  );
}

/** 시안 `Social Login / Property 1=Kakao` 안 말풍선 벡터 — Figma 에서 SVG 로 내보낸 모양 그대로, 색은 글자색(gray/900) */
function KakaoBubble() {
  return (
    <SvgIcon viewBox="0 0 16 16" className="size-dimension-16 shrink-0">
      <path d="M8.00124 0C3.58136 0 0 3.06427 0 6.84386C0 9.27322 1.48194 11.4078 3.7135 12.6214L2.95893 15.6706C2.93053 15.7616 2.95277 15.8592 3.01328 15.9264C3.05774 15.9741 3.11701 16 3.17505 16C3.22569 16 3.27507 15.9827 3.31706 15.9458L6.56005 13.575C7.02686 13.6465 7.50725 13.6855 7.99876 13.6855C12.4174 13.6855 16 10.6211 16 6.84163C16 3.06217 12.4187 0 8.00124 0Z" />
    </SvgIcon>
  );
}

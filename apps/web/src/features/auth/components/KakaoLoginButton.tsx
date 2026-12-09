/**
 * 카카오 로그인 버튼 — 시안 로그인 화면(`3015:120202`)의 `Social Login / Property 1=Kakao`.
 * 이 화면에서만 쓰는 브랜드 버튼이고 인증 라우트로 가는 링크(`<a>`)라 공용 `Button`(`<button>` 만, 노랑 변형 없음)을 쓰지 않는다.
 * 크기는 시안대로 높이 56 · 모서리 12 · 좌우 40 · 칸 사이 8, 글자는 Body 1 Normal/Bold · gray/900.
 * 시안의 말풍선 아이콘(16×16)은 아이콘 컴포넌트가 아직 없어 넣지 않았다 — 아이콘이 생기면 글자 앞에 둔다.
 */
import type { ComponentProps } from 'react';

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
      카카오로 시작하기
    </a>
  );
}

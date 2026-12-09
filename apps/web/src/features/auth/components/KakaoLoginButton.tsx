/**
 * 카카오 로그인 버튼 — 시안 COMMON-01(`2352:8408`)의 `Button/Button`(Solid · Primary · Large)에 바탕만 카카오 노랑으로 덮은 것.
 * 이 화면에서만 쓰는 브랜드 버튼이고 인증 라우트로 가는 링크(`<a>`)라 공용 `Button`(`<button>` 만, 노랑 변형 없음)을 쓰지 않는다.
 * 크기는 공용 `Button` Large 와 같다(높이 48 · 모서리 14 · 좌우 20), 글자는 시안대로 Medium.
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
        // ⚠️ C-56 예외: 시안 바탕 #fae64d · 글자 #1d1b13 · 모서리 14 는 토큰 파일에 없어 시안 값 그대로 쓴다 — 토큰이 생기면 바꾼다
        'inline-flex h-dimension-48 items-center justify-center rounded-[14px] bg-[#fae64d] px-20 typo-body-2-normal-medium text-[#1d1b13] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900',
        className,
      )}
      onClick={clearAccessToken}
      {...props}
    >
      카카오로 시작하기
    </a>
  );
}

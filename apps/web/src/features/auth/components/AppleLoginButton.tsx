/**
 * 애플 로그인 버튼 — 시안 로그인 화면(`5847:13589`)의 `Apple Login Button`(높이 56 · 모서리 12 · 검정 바탕, 가운데에 애플 공식 버튼 이미지).
 * 로고와 글자는 그리지 않고 애플이 웹에 내려 주는 공식 이미지를 쓴다 — 직접 만든 버튼은 앱 심사에서 따로 보고, 애플 로고 파일은 라이선스가 웹에 싣는 것을 막는다.
 * 글자가 카카오 버튼보다 큰 것은 애플이 버튼 높이에 맞춰 정한 비율이다(높이의 43%).
 * 누르면 카카오 버튼처럼 인증 라우트로 가는 링크(`<a>`)다.
 */
import Image from 'next/image';
import type { ComponentProps, MouseEvent } from 'react';

import {
  APPLE_BUTTON_IMAGE,
  opensElsewhere,
  toAppleLoginPath,
} from '@/features/auth/utils';
import { clearAccessToken } from '@/lib/api/access-token';
import { cn } from '@/lib/cn';

interface AppleLoginButtonProps extends Omit<
  ComponentProps<'a'>,
  'children' | 'href' | 'onClick'
> {
  /** 로그인 뒤 갈 곳 */
  next: string;
  /** 애플 화면으로 떠난다 */
  onLeave: () => void;
}

export function AppleLoginButton({
  next,
  onLeave,
  className,
  ...props
}: AppleLoginButtonProps) {
  // 누르는 순간 남아 있던 액세스 토큰을 지운다 — 다른 계정으로 로그인해도 앞 계정의 토큰이 쓰이지 않게
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    clearAccessToken();
    if (!opensElsewhere(event)) onLeave();
  }

  return (
    // 라우트 핸들러로 가는 이동이라 <Link>(미리 가져오기 · 화면 안 이동)가 아니라 <a> 다
    <a
      href={toAppleLoginPath(next)}
      className={cn(
        'inline-flex h-dimension-56 items-center justify-center overflow-hidden rounded-12 bg-black typo-body-1-normal-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900',
        className,
      )}
      onClick={handleClick}
      {...props}
    >
      {/* 애플 주소에서 바로 받는다(`unoptimized`) — 우리 서버가 줄이거나 복사해 두지 않는다. 못 받으면 대체 글자가 버튼 글자로 보이게 색을 되돌린다(`next/image` 는 대체 글자를 투명하게 둔다) */}
      <Image
        src={APPLE_BUTTON_IMAGE.src}
        alt="Apple로 로그인"
        width={APPLE_BUTTON_IMAGE.width}
        height={APPLE_BUTTON_IMAGE.height}
        className="text-center"
        style={{ color: 'inherit' }}
        loading="eager"
        unoptimized
      />
    </a>
  );
}

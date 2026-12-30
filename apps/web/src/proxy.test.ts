// @vitest-environment node
// 잡으려는 실패: 회원 화면을 MEMBER_ROUTES 에 넣고 proxy matcher 에서 빠뜨려 로그인 안 된 사람이 그 화면에 들어감,
// 인증 라우트 · 약관 화면까지 proxy 를 거쳐 로그인 화면으로 보내짐
// matcher 는 빌드 때 읽어 상수만 쓸 수 있어 MEMBER_ROUTES 와 한 곳으로 합칠 수 없다 — 둘이 맞는지는 여기서 본다.
// unstable_doesMiddlewareMatch 는 Next 의 proxy 시험 도구(실험 기능)다 — Next 를 올려 이름이 바뀌면 이 시험이 먼저 깨진다.
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';

import { describe, expect, it } from 'vitest';

import { MEMBER_ROUTES } from '@/lib/api/session-routes';
import { ROUTES } from '@/lib/routes';
import { config } from '@/proxy';

const runsProxy = (url: string) =>
  unstable_doesMiddlewareMatch({ config, url });

describe('proxy matcher', () => {
  it.each([...MEMBER_ROUTES, ROUTES.login])(
    '%s 에서 proxy 가 돈다',
    (route) => {
      expect(runsProxy(route)).toBe(true);
    },
  );

  // 첫 화면과 가입 동의는 아래 화면이 없는 한 장이라 뺀다
  it.each(
    MEMBER_ROUTES.filter(
      (route) => route !== ROUTES.home && route !== ROUTES.signupConsent,
    ),
  )('%s 아래 화면에서도 proxy 가 돈다', (route) => {
    expect(runsProxy(`${route}/detail`)).toBe(true);
  });

  it.each(['/auth/refresh', '/auth/kakao/callback', ROUTES.terms])(
    '%s 는 proxy 를 거치지 않는다',
    (route) => {
      expect(runsProxy(route)).toBe(false);
    },
  );
});

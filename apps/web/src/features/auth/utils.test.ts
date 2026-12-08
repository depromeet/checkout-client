// 잡으려는 실패: 카카오 로그인을 마친 뒤 원래 보던 곳으로 못 돌아옴, 다른 사이트 주소를 next 로 실어 보냄,
// 진입 모션 부품이 시안 자리에서 벗어남(장면 위쪽 띠를 빼지 않음 · 폭과 높이 기준을 바꿔 씀)
import { describe, expect, it } from 'vitest';

import { toKakaoLoginPath, toLoginIntroStyle } from '@/features/auth/utils';

describe('toKakaoLoginPath', () => {
  it('돌아갈 곳을 next 로 싣는다', () => {
    expect(toKakaoLoginPath('/items')).toBe('/auth/kakao/login?next=%2Fitems');
  });

  it('돌아갈 곳이 안전하지 않으면 next 를 붙이지 않는다', () => {
    expect(toKakaoLoginPath('https://evil.com')).toBe('/auth/kakao/login');
  });
});

describe('toLoginIntroStyle', () => {
  it('시안 좌표를 장면(393×394, 위쪽 191.25 를 뺀 띠) 비율로 바꾸고 시작 시간을 싣는다', () => {
    expect(
      toLoginIntroStyle({
        box: { x: 196.5, y: 388.25, w: 393, h: 197 },
        delay: 1.7,
      }),
    ).toEqual({
      left: '50%',
      top: '50%',
      width: '100%',
      height: '50%',
      animationDelay: '1.7s',
    });
  });
});

// 잡으려는 실패: 맥이라고 알리는 iPad 를 PC 로 보거나, 터치 화면이 있는 윈도우 노트북 · 맥을 휴대폰으로 보는 것
import { describe, expect, it } from 'vitest';

import { isMobileDevice } from '@/lib/device';

const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

describe('isMobileDevice', () => {
  it.each([
    [
      'iPhone',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15',
      5,
      true,
    ],
    [
      'Android',
      'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
      5,
      true,
    ],
    ['맥이라고 알리는 iPad', MAC, 5, true],
    ['맥', MAC, 0, false],
    [
      '터치 화면이 있는 윈도우',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
      10,
      false,
    ],
  ])('%s', (_name, userAgent, maxTouchPoints, expected) => {
    expect(isMobileDevice({ userAgent, maxTouchPoints })).toBe(expected);
  });
});

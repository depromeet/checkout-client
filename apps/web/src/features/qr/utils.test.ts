// 잡으려는 실패: 기기를 잘못 갈라 다른 스토어로 보냄
import { describe, expect, it } from 'vitest';

import { toQrDevice } from '@/features/qr/utils';

describe('toQrDevice', () => {
  it.each([
    [
      'iPhone',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      'ios',
    ],
    [
      'Android',
      'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36',
      'android',
    ],
    [
      '맥',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
      'other',
    ],
    ['user-agent 없음', '', 'other'],
  ])('%s', (_name, userAgent, expected) => {
    expect(toQrDevice(userAgent)).toBe(expected);
  });
});

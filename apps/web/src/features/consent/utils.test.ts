// 잡으려는 실패: 시행일 당일에도 공지가 뜸 · 전날 밤에 이미 사라짐(기기 시간대로 자름), 본문 시행일이 하루 어긋남
import { describe, expect, it } from 'vitest';

import {
  isBeforeEffectiveDate,
  toEffectiveDateText,
} from '@/features/consent/utils';

const EFFECTIVE_AT = '2027-01-10T00:00:00+09:00';

describe('isBeforeEffectiveDate', () => {
  it('한국 시간 시행일 전날까지다', () => {
    expect(
      isBeforeEffectiveDate(
        EFFECTIVE_AT,
        new Date('2027-01-09T23:59:59+09:00'),
      ),
    ).toBe(true);
    expect(
      isBeforeEffectiveDate(
        EFFECTIVE_AT,
        new Date('2027-01-10T00:00:00+09:00'),
      ),
    ).toBe(false);
  });
});

describe('toEffectiveDateText', () => {
  it('약관 본문의 날짜 모양으로 쓴다', () => {
    expect(toEffectiveDateText(EFFECTIVE_AT)).toBe('2027년 1월 10일');
  });
});

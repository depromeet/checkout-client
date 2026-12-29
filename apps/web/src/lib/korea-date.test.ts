// 잡으려는 실패: 날짜를 기기 시간대로 잘라 같은 저장물이 화면마다 하루 앞뒤로 갈리는 것,
// 한국 자정(UTC 15:00) 경계에서 날짜 · 날 수 · 다음 자정을 하루 어긋나게 잡는 것, 시안 날짜 모양(2026.01.05)이 아닌 것,
// 몇 달 전 날짜가 없는 달(2월 30일)에서 다음 달로 넘어가는 것
import { describe, expect, it } from 'vitest';

import {
  formatKoreaDate,
  koreaCalendarDaysBetween,
  startOfKoreaDay,
  startOfKoreaDayMonthsAgo,
  startOfNextKoreaDay,
  toKoreaDay,
} from '@/lib/korea-date';

// 시험은 한국이 아닌 기기 시간대에서 돈다(vitest.setup.ts) — 기기 시간대로 자르면 아래 경계에서 실패한다

describe('formatKoreaDate', () => {
  it('점으로 나눈 연 · 월 · 일이고 한 자리는 0을 붙인다', () => {
    expect(formatKoreaDate('2026-12-12T03:00:00Z')).toBe('2026.12.12');
    expect(formatKoreaDate('2026-01-05T03:00:00Z')).toBe('2026.01.05');
  });

  it('UTC 로는 전날이어도 한국 자정을 넘었으면 다음 날이다', () => {
    expect(formatKoreaDate('2026-11-29T14:59:59Z')).toBe('2026.11.29');
    expect(formatKoreaDate('2026-11-29T15:00:00Z')).toBe('2026.11.30');
  });

  it('해가 바뀌는 한국 자정도 한국 날짜로 자른다', () => {
    expect(formatKoreaDate('2026-12-31T15:00:00Z')).toBe('2027.01.01');
  });
});

describe('toKoreaDay', () => {
  it('Date 도 한국 날짜로 읽는다', () => {
    expect(toKoreaDay(new Date('2026-02-28T15:30:00Z'))).toEqual({
      year: 2026,
      month: 3,
      day: 1,
    });
  });
});

describe('startOfKoreaDay · startOfNextKoreaDay', () => {
  it('한국 날짜의 0시와 다음 날 0시를 돌려준다', () => {
    const lateNight = '2026-12-12T23:59:59+09:00';
    expect(startOfKoreaDay(lateNight)).toBe(
      Date.parse('2026-12-12T00:00:00+09:00'),
    );
    expect(startOfNextKoreaDay(lateNight)).toBe(
      Date.parse('2026-12-13T00:00:00+09:00'),
    );
  });

  it('한국 자정 정각은 그날의 시작이다', () => {
    const midnight = '2026-12-12T00:00:00+09:00';
    expect(startOfKoreaDay(midnight)).toBe(Date.parse(midnight));
    expect(startOfNextKoreaDay(midnight)).toBe(
      Date.parse('2026-12-13T00:00:00+09:00'),
    );
  });
});

describe('koreaCalendarDaysBetween', () => {
  it('24시간이 안 지났어도 한국 자정을 넘겼으면 하루다', () => {
    expect(
      koreaCalendarDaysBetween(
        '2026-12-06T23:50:00+09:00',
        '2026-12-07T00:10:00+09:00',
      ),
    ).toBe(1);
  });

  it('UTC 날짜가 달라도 한국 날짜가 같으면 0일이다', () => {
    // UTC 로는 12/6 23:00 과 12/7 01:00
    expect(
      koreaCalendarDaysBetween(
        '2026-12-07T08:00:00+09:00',
        '2026-12-07T10:00:00+09:00',
      ),
    ).toBe(0);
  });

  it('뒤 시각이 앞서면 음수다', () => {
    expect(
      koreaCalendarDaysBetween(
        '2026-12-08T01:00:00+09:00',
        '2026-12-07T09:00:00+09:00',
      ),
    ).toBe(-1);
  });
});

describe('startOfKoreaDayMonthsAgo', () => {
  it('한국 날짜로 몇 달 전 같은 날의 0시다 (UTC 로는 아직 전날)', () => {
    expect(startOfKoreaDayMonthsAgo('2026-12-23T01:00:00+09:00', 3)).toBe(
      Date.parse('2026-09-23T00:00:00+09:00'),
    );
  });

  it('해를 넘긴다', () => {
    expect(startOfKoreaDayMonthsAgo('2027-01-15T12:00:00+09:00', 1)).toBe(
      Date.parse('2026-12-15T00:00:00+09:00'),
    );
  });

  it('그 달에 같은 날이 없으면 말일이다', () => {
    expect(startOfKoreaDayMonthsAgo('2026-03-31T12:00:00+09:00', 1)).toBe(
      Date.parse('2026-02-28T00:00:00+09:00'),
    );
  });
});

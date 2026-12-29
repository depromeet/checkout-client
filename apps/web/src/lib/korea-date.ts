/**
 * 화면의 날짜는 모두 한국 시간으로 자른다(결정 기록 0017, C-64). 서버는 UTC 시각(`…Z`)을 준다.
 * 한국은 1988년 뒤로 서머타임이 없어 UTC+9 로 고정이다 — 시간대 표를 찾지 않고 9시간을 더해 날짜를 읽는다.
 */
const KOREA_UTC_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 서버 시각 문자열(ISO) 또는 `Date` */
type Instant = string | Date;

/** 한국 시간 달력 날짜. `month` 는 1~12 */
export interface KoreaDay {
  year: number;
  month: number;
  day: number;
}

/** UTC 읽기 함수(`getUTC…`)로 읽으면 한국 시간 벽시계 값이 나오는 Date */
function toKoreaWallClock(instant: Instant) {
  return new Date(new Date(instant).getTime() + KOREA_UTC_OFFSET_MS);
}

export function toKoreaDay(instant: Instant): KoreaDay {
  const wallClock = toKoreaWallClock(instant);
  return {
    year: wallClock.getUTCFullYear(),
    month: wallClock.getUTCMonth() + 1,
    day: wallClock.getUTCDate(),
  };
}

/** 시안 날짜 모양 `2026.12.12` — 화면에 날짜를 쓸 때는 이것만 쓴다 */
export function formatKoreaDate(instant: Instant) {
  const { year, month, day } = toKoreaDay(instant);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${year}.${pad(month)}.${pad(day)}`;
}

/** 그 시각이 속한 한국 날짜의 0시(ms) */
export function startOfKoreaDay(instant: Instant) {
  const { year, month, day } = toKoreaDay(instant);
  return Date.UTC(year, month - 1, day) - KOREA_UTC_OFFSET_MS;
}

/** 그 시각 다음에 오는 한국 자정(ms) */
export function startOfNextKoreaDay(instant: Instant) {
  return startOfKoreaDay(instant) + DAY_MS;
}

/** 한국 달력 날짜로 센 날 수. 한국 자정을 넘기면 하루다 */
export function koreaCalendarDaysBetween(from: Instant, to: Instant) {
  return Math.round((startOfKoreaDay(to) - startOfKoreaDay(from)) / DAY_MS);
}

/**
 * 그 시각의 한국 날짜에서 `months` 달 전 날짜의 0시(ms). 그 달에 같은 날이 없으면 말일이다(3월 31일의 1개월 전은 2월 28일).
 */
export function startOfKoreaDayMonthsAgo(instant: Instant, months: number) {
  const { year, month, day } = toKoreaDay(instant);
  const lastDay = new Date(Date.UTC(year, month - months, 0)).getUTCDate();
  return (
    Date.UTC(year, month - 1 - months, Math.min(day, lastDay)) -
    KOREA_UTC_OFFSET_MS
  );
}

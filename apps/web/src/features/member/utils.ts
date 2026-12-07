// 서비스가 한국 사용자 대상이라 날짜는 한국 시간으로 자른다 — 기기 시간대에 따라 가입일이 하루 갈리지 않게
const SERVICE_TIME_ZONE = 'Asia/Seoul';

const DATE_PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: SERVICE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** 서버 시각(ISO)을 시안 날짜 모양 `2026.12.12` 로 */
export function formatDate(isoDateTime: string) {
  // en-CA 는 `2026-12-12` 로 찍는다 — 시안 구분자 점으로 바꾼다
  return DATE_PARTS.format(new Date(isoDateTime)).replaceAll('-', '.');
}

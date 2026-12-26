import { toKoreaDay } from '@/lib/korea-date';

/** 약관 본문에 쓰는 시행일 — `2026년 12월 12일`. 정하기 전 글은 화면에 나가지 않는다(`terms-change.ts`) */
export function toEffectiveDateText(effectiveAt: string | null): string {
  if (effectiveAt === null) return '(시행일 미정)';
  const { year, month, day } = toKoreaDay(effectiveAt);
  return `${year}년 ${month}월 ${day}일`;
}

/** 약관 변경 공지를 띄우는 때인가 — 시행일 전날까지 */
export function isBeforeEffectiveDate(effectiveAt: string, now: Date): boolean {
  return now.getTime() < new Date(effectiveAt).getTime();
}

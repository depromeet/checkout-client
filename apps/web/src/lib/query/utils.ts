import { hashKey } from '@tanstack/react-query';

import type { ItemDailyLimit } from '@/lib/api/import-card.schema';

/**
 * 같은 변수로 진행 중인 뮤테이션이 이미 있나 — 있으면 새로 보내지 않는다(연타 · 중복 제출).
 * 변수는 내용으로 비교한다: 객체 키 순서가 달라도, 새로 만든 객체여도 내용이 같으면 같은 요청이다.
 */
export function isAlreadyPending(
  pendingVariables: readonly unknown[],
  variables: unknown,
) {
  const key = hashKey([variables]);
  return pendingVariables.some((pending) => hashKey([pending]) === key);
}

/** 한도까지 남은 개수 — 동시에 저장해 used 가 limit 을 넘어도 음수로 보이지 않게 한다 */
export function remainingCount({ used, limit }: ItemDailyLimit) {
  return Math.max(limit - used, 0);
}

/** 오늘 한도를 다 썼나 — 서버가 준 쓴 횟수가 한도에 닿았으면 더 보낼 수 없다 */
export function isLimitUsedUp({ used, limit }: ItemDailyLimit) {
  return used >= limit;
}

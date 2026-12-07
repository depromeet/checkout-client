import { hashKey } from '@tanstack/react-query';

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

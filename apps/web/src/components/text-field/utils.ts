import type { AriaAttributes } from 'react';

/** `aria-invalid` 는 `true` · `'true'` 둘 다 올 수 있다 — Text Field · Text Area 가 오류 색을 고를 때 쓴다 */
export function isInvalid(value: AriaAttributes['aria-invalid']) {
  return value === true || value === 'true';
}

/**
 * 시안 State=Disabled 모양으로 그릴지 — `disabled`, 또는 `aria-disabled` 가 참일 때.
 * `aria-disabled` 는 모양만 꺼진 칸이다 — 누르면 안내를 띄워야 해(동의 철회 중, PRD COMMON-03) 클릭을 막는 `disabled` 를 쓸 수 없을 때.
 * 입력은 쓰는 쪽이 `readOnly` 로 막는다
 */
export function looksDisabled(
  disabled: boolean,
  ariaDisabled: AriaAttributes['aria-disabled'],
) {
  return disabled || ariaDisabled === true || ariaDisabled === 'true';
}

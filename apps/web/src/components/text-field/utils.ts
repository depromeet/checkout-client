import type { AriaAttributes } from 'react';

/** `aria-invalid` 는 `true` · `'true'` 둘 다 올 수 있다 — Text Field · Text Area 가 오류 색을 고를 때 쓴다 */
export function isInvalid(value: AriaAttributes['aria-invalid']) {
  return value === true || value === 'true';
}

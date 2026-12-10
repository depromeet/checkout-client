import type { AriaAttributes, KeyboardEvent } from 'react';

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

// 단축키 가운데 칸 내용을 바꾸는 것 — 붙여넣기 · 잘라내기
const EDIT_SHORTCUT_KEYS = new Set(['v', 'x']);

/**
 * 모양만 꺼진 칸(`aria-disabled`)에서 쓰려고 누른 키인지 — 글자 키 · Enter · 붙여넣기 · 잘라내기.
 * 키보드로 들어온 사람도 막힌 이유를 알게 쓰는 쪽이 이때 안내한다. 들어올 때(포커스) 띄우면 창을 닫을 때 포커스가 칸으로 돌아와 다시 열린다.
 * 한글 같은 조합 입력은 글자 대신 key 'Process' 를 보내 조합 중(`isComposing`)과 함께 본다(`ChatComposer` 와 같은 판별).
 * Tab · 방향 키, 복사 · 전체 선택 같은 읽기 단축키는 쓰려는 것이 아니라 뺀다
 */
export function isTypingKey(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey)
    return EDIT_SHORTCUT_KEYS.has(event.key.toLowerCase());
  if (event.altKey) return false;
  return (
    event.key.length === 1 ||
    event.key === 'Enter' ||
    event.key === 'Process' ||
    event.nativeEvent.isComposing
  );
}

// 잡으려는 실패:
// - 토큰에 없는 클래스(`typo-*` · `*-dimension-*` · 색)가 소스에 들어와도 아무 검사도 실패하지 않는 것 (#15)
// - 있는 토큰 · Tailwind 기본 클래스 · 주석 속 예시를 잘못 걸어 검사가 늘 빨간 것
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  blankComments,
  check,
  findUnknownClasses,
  readTokens,
} from './check-token-classes.mjs';

const CSS = `
@theme static {
  --color-*: initial;
  --color-white: #FFFFFF;
  --color-gray-50: #F4F4F5;
  --dimension-24: 24px;
  --dimension-0_5: 0.5px;
  --border-width-field-border: 1px;
}
@theme inline {
  --color-foreground-negative-primary: var(--semantic-foreground-negative-primary);
}
@utility size-dimension-* {
  width: --value(--dimension-*);
  height: --value(--dimension-*);
}
@utility min-h-dimension-* {
  min-height: --value(--dimension-*);
}
@utility border-width-* {
  border-width: --value(--border-width-*);
}
@utility typo-body-1-normal-bold {
  font-size: 16px;
}
`;

const tokens = readTokens([CSS]);
const classes = (source) =>
  findUnknownClasses(source, tokens).map((hit) => hit.className);

test('CSS 에서 값 없는 유틸리티 · 토큰 유틸리티 · 이름공간 토큰을 읽는다', () => {
  assert.equal(tokens.exact.has('typo-body-1-normal-bold'), true);
  assert.equal(tokens.functional.get('size-dimension'), 'dimension');
  assert.equal(tokens.functional.get('border-width'), 'border-width');
  assert.deepEqual([...tokens.keys.get('dimension')].sort(), ['0_5', '24']);
  assert.equal(
    tokens.keys.get('color').has('foreground-negative-primary'),
    true,
  );
});

test('있는 토큰 클래스와 Tailwind 기본 클래스는 걸지 않는다', () => {
  assert.deepEqual(
    classes(
      `<div className="typo-body-1-normal-bold size-dimension-24 min-h-dimension-0.5 border-width-field-border bg-gray-50 text-white/60 hover:text-foreground-negative-primary text-center bg-transparent border-t shadow-normal-small rounded-full" />`,
    ),
    [],
  );
});

test('없는 글자 토큰을 건다', () => {
  assert.deepEqual(classes(`cn('typo-body-1-bold', 'p-16')`), [
    'typo-body-1-bold',
  ]);
});

test('없는 크기 유틸리티와 없는 크기 값을 건다', () => {
  assert.deepEqual(
    classes(`<div className="max-w-dimension-24 size-dimension-26" />`),
    ['max-w-dimension-24', 'size-dimension-26'],
  );
});

test('없는 테두리 두께 토큰을 건다', () => {
  assert.deepEqual(classes(`'border-width-thick'`), ['border-width-thick']);
});

test('토큰 색 묶음으로 시작하는데 없는 색을 건다', () => {
  assert.deepEqual(
    classes(
      `<p className="text-gray-55 ring-offset-white border-x-gray-50 bg-foreground-negative-secondary/50" />`,
    ),
    ['text-gray-55', 'bg-foreground-negative-secondary/50'],
  );
});

test('주석 속 예시는 걸지 않고 줄 번호는 그대로 둔다', () => {
  const source = `// size-dimension-99 는 없다\n/* typo-nope */\nconst url = 'https://x.dev/typo-a';\n<b className="typo-nope" />`;
  assert.equal(blankComments(source).split('\n').length, 4);
  const hits = findUnknownClasses(source, tokens);
  assert.deepEqual(
    hits.map((hit) => hit.className),
    ['typo-a', 'typo-nope'],
  );
  assert.equal(source.slice(0, hits[1].index).split('\n').length, 4);
});

test('한 줄 주석 속 슬래시 별표가 아래 코드를 가리지 않는다', () => {
  const source = `// 예: features/*/index.ts\n<p className="typo-nope" />\n/** 설명 */`;
  assert.deepEqual(classes(source), ['typo-nope']);
});

test('지금 웹 소스에는 토큰에 없는 클래스가 없다', () => {
  assert.deepEqual(check(), []);
});

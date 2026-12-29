// 잡으려는 실패: 장부 번호를 지우거나 합친 PR 이 룰 · 주석의 인용을 빠뜨려, 없는 번호나 결번을 가리키는 인용이 남는 것,
// 또는 결번을 새 기준에 다시 붙여 옛 인용이 엉뚱한 기준을 가리키는 것
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  badCitations,
  check,
  readLedger,
  reusedNumbers,
} from './check-standards-index.mjs';

const LEDGER = `# 코드 기준 장부

### C-17 조회 컴포넌트는 성공 화면만 그린다 · \`예시\`

- 기준: 경계는 C-17 이 맡는다.

## 결번 — 어디로 갔나

| 번호 | 처리 | 지금 자리 |
| ---- | ---- | --------- |
| C-63 경계 단위 | C-17 과 한 결정 | C-17 |
`;

test('장부의 제목은 살아 있는 번호, 결번 표의 첫 칸은 결번이다', () => {
  const { live, retired } = readLedger(LEDGER);
  assert.deepEqual([...live], ['17']);
  assert.deepEqual([...retired], ['63']);
});

test('결번을 가리키는 인용은 결번이라고 알린다', () => {
  const ledger = readLedger(LEDGER);
  assert.deepEqual(badCitations('경계는 부르는 쪽이 둔다(C-63)', ledger), [
    { line: 1, number: 'C-63', retired: true },
  ]);
});

test('장부에 없는 번호를 가리키는 인용을 잡는다', () => {
  const ledger = readLedger(LEDGER);
  assert.deepEqual(badCitations('첫 줄\n새 기준(C-99)', ledger), [
    { line: 2, number: 'C-99', retired: false },
  ]);
});

test('살아 있는 번호 인용 · 번호 자리표시(C-xx)는 통과한다', () => {
  const ledger = readLedger(LEDGER);
  assert.deepEqual(badCitations('성공 화면만(C-17) · 모양 `C-xx`', ledger), []);
});

test('결번을 새 기준 제목에 다시 붙이면 잡는다', () => {
  const reusing = LEDGER.replace(
    '### C-17 ',
    '### C-63 새 기준 · `글`\n\n### C-17 ',
  );
  assert.deepEqual(reusedNumbers(reusing, readLedger(reusing)), [
    { line: 3, number: 'C-63' },
  ]);
});

const MOBILE_LEDGER = `# 앱 코드 기준 장부

### M-05 네이티브 코드는 진짜 소스 파일로 둔다 · \`예시\`

## 결번 — 어디로 갔나

| 번호 | 처리 | 지금 자리 |
| ---- | ---- | --------- |
| M-02 옛 자리 기준 | M-05 와 합침 | M-05 |
`;

test('앱 장부는 M 번호로 읽고, M 인용만 본다', () => {
  const ledger = readLedger(MOBILE_LEDGER, 'M');
  assert.deepEqual([...ledger.live], ['05']);
  assert.deepEqual([...ledger.retired], ['02']);
  assert.deepEqual(
    badCitations(
      '모듈로(M-05) · 옛 기준(M-02) · 없는 기준(M-99) · 웹(C-17)',
      ledger,
    ),
    [
      { line: 1, number: 'M-02', retired: true },
      { line: 1, number: 'M-99', retired: false },
    ],
  );
});

test('SVG 경로 값은 번호 인용으로 보지 않는다', () => {
  const ledger = readLedger(MOBILE_LEDGER, 'M');
  assert.deepEqual(
    badCitations('<path d="M-12 3h4 C-17 2" /> 기준(M-99)', ledger),
    [{ line: 1, number: 'M-99', retired: false }],
  );
});

test('웹 장부 검사는 M 인용을 보지 않는다', () => {
  assert.deepEqual(badCitations('앱 기준(M-99)', readLedger(LEDGER)), []);
});

test('앱 장부도 결번을 새 기준 제목에 다시 붙이면 잡는다', () => {
  const reusing = MOBILE_LEDGER.replace(
    '### M-05 ',
    '### M-02 새 기준 · `글`\n\n### M-05 ',
  );
  assert.deepEqual(reusedNumbers(reusing, readLedger(reusing, 'M')), [
    { line: 3, number: 'M-02' },
  ]);
});

test('레포의 인용은 모두 장부에 살아 있는 번호를 가리킨다', () => {
  assert.deepEqual(check(), []);
});

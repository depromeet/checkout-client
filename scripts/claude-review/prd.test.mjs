// 잡으려는 실패: 지어낸 PRD 인용이 공개 댓글로 나가는 것, 커밋을 더 올리면 앞에서 찾은 다른 점이 사라지는 것,
// 결정 기록(지난 결정)을 지금 결론으로 읽는 것, PRD 를 못 받았는데 "다른 점 없음"으로 보이는 것,
// 다른 점을 아무도 못 보고 넘어가는 것, 커밋을 올릴 때마다 같은 댓글이 또 달리는 것
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import {
  changedFiles,
  formatPrd,
  fromMarker,
  mergeDiffs,
  parsePrd,
  prdComments,
  pendingLines,
  pendingText,
  quoteLine,
  selectPrd,
  targetPrefixes,
  toMarker,
} from './prd.mjs';
import { formatSummary, prdPrompt, prdReview } from './review.mjs';

const PRD = `# PRD
## 3. 기능 목록
### 4-1. 가져오기
#### 요구사항
- **IMPORT-01** 링크 하나로 저장한다
  - 메모는 200자까지다
- **IMPORT-07** 공유하기로 담는다
#### 화면 상태
**앱 공유 시트 (IMPORT-07)**
| 로그인 풀림 | "CheckOut 앱을 열어 주세요"를 보여 준다 |
#### 결정 기록
<details><summary>펼치기</summary>

- **IMPORT-01**
  - 11/18 확정: 메모는 100자까지다
</details>
### 4-4. 채팅
- **CHAT-06** 하루 30번까지 묻는다
### 4-6. 공통 조건
- 본인 저장물만 다룬다
## 5. 범위 밖
| — | 영상 구간 저장 | 후순위 |
## 6. 열린 질문
`;
const rows = parsePrd(PRD);
const DIFF = {
  id: 'IMPORT-01',
  kind: 'PRD 와 다름',
  prd: '메모는 200자까지다',
  path: 'apps/web/src/features/import/utils.ts',
  line: 3,
  now: '메모를 300자까지 받는다',
  side: '웹',
  pending: 0,
};
const READY = { skipped: '', sha: 'abc1234', previous: [], specPrs: [] };

test('바뀐 파일로 기능을 고른다 — 웹 · 앱을 가리지 않는다', () => {
  const web = 'apps/web/src/features/chat/components/Chat.tsx';
  assert.deepEqual(targetPrefixes([web], []), ['CHAT']);
  assert.deepEqual(
    targetPrefixes(['apps/mobile/src/features/share/share-api.ts'], []),
    ['IMPORT', 'COMMON'],
  );
  assert.deepEqual(targetPrefixes([web], ['COMMON-04']), ['COMMON', 'CHAT']);
});

test('짝이 분명하지 않으면 전체, 앱 · 웹 코드가 없으면 대조하지 않는다', () => {
  assert.deepEqual(
    targetPrefixes(['apps/mobile/src/features/shell/utils.ts'], []),
    [],
  );
  assert.deepEqual(
    targetPrefixes(
      [
        'apps/web/src/features/chat/utils.ts',
        'apps/web/src/components/Button.tsx',
      ],
      [],
    ),
    [],
  );
  assert.equal(
    targetPrefixes(
      ['.github/workflows/ci.yml', 'apps/web/src/features/chat/utils.test.ts'],
      ['CHAT-06'],
    ),
    null,
  );
});

test('지운 파일도 바뀐 파일로 센다', () => {
  assert.deepEqual(
    changedFiles('--- a/a.ts\n+++ /dev/null\n--- /dev/null\n+++ b/b.ts'),
    ['a.ts', 'b.ts'],
  );
});

test('고른 절과 늘 보는 절만, 결정 기록은 빼고 넘긴다', () => {
  const { text, sections } = selectPrd(rows, ['IMPORT']);
  assert.deepEqual(sections, ['4-1']);
  assert.match(text, /200자까지다/);
  assert.match(text, /본인 저장물만[\s\S]*영상 구간 저장/);
  assert.doesNotMatch(text, /100자까지다|하루 30번/);
  assert.match(selectPrd(rows, []).text, /하루 30번/);
  assert.doesNotMatch(selectPrd(rows, []).text, /100자까지다/);
});

test('인용은 PRD 본문에 있어야 한다 — 지난 결정 · 지어낸 문장 · 너무 짧은 말은 안 된다', () => {
  assert.equal(quoteLine(rows, '메모는 200자까지다'), 6);
  assert.equal(quoteLine(rows, '"CheckOut 앱을 … 보여 준다"'), 10);
  assert.equal(quoteLine(rows, '메모는 100자까지다'), null);
  assert.equal(quoteLine(rows, '메모는 300자까지다'), null);
  assert.equal(quoteLine(rows, '메모'), null);
});

test('인용이 원문에 없으면 싣지 않고 몇 개 뺐는지 적는다', () => {
  const made = { ...DIFF, prd: '메모는 500자까지다' };
  const { diffs, dropped } = mergeDiffs({ diffs: [DIFF, made] }, READY, rows);
  assert.deepEqual([diffs.length, dropped], [1, 1]);
  assert.match(
    formatPrd({
      prd: { compared: true },
      prepared: READY,
      diffs,
      dropped,
      rows,
    }),
    /인용을 찾지 못해 뺀 것 1개/,
  );
});

test('PRD 보다 먼저 만든 기능 — 열린 spec PR 의 문장이나 번호가 있으면 싣고, 지어낸 인용은 뺀다', () => {
  const prepared = {
    ...READY,
    specPrs: [
      { number: 83, title: 'x', lines: ['+ - 다른 문장을 하나 더한다'] },
      {
        number: 87,
        title: 'y',
        lines: ['- - 없어질 문장이다', '+ - 애플 버튼 모양 · `결정 필요`'],
      },
    ],
  };
  const make = (prd, pending) => ({
    ...DIFF,
    kind: '결정 필요 · 범위 밖을 만듦',
    now: `${prd}${pending}`,
    prd,
    pending,
  });
  const { diffs, dropped } = mergeDiffs(
    {
      diffs: [
        make('애플 버튼 모양 · 결정 필요', 0), // 번호를 안 적어도 찾는다
        make(' ', 87), // 인용 없이 번호만
        make('', 99), // 열려 있지 않은 번호
        make('지어낸 문장을 옮겼다', 87),
        make('없어질 문장이다', 87), // 들어올 줄이 아니다
      ],
    },
    prepared,
    rows,
  );
  assert.deepEqual(
    diffs.map((diff) => [diff.prd, diff.pending]),
    [
      ['애플 버튼 모양 · 결정 필요', 87],
      ['', 87],
    ],
  );
  assert.equal(dropped, 3);
  const show = (list, from) =>
    formatPrd({
      prd: { compared: true },
      prepared: from,
      diffs: list,
      dropped: 0,
      rows,
      unplaced: list,
    });
  assert.match(show(diffs, prepared), /spec #87 에 들어올 문장/);
  assert.match(show(diffs, prepared), /바뀌는 중\*\*.*\[spec #87\]/);
  // spec PR 이 닫히면 "바뀌는 중"도 "들어올 문장"도 아니다
  const later = mergeDiffs({}, { ...READY, previous: diffs }, rows).diffs;
  assert.doesNotMatch(show(later, READY), /spec #87/);
});

test('PRD 에 없음은 인용 없이도 싣고, 틀린 인용과 모르는 spec PR 번호는 지운다', () => {
  const { diffs } = mergeDiffs(
    {
      diffs: [
        { ...DIFF, kind: 'PRD 에 없음', prd: '없는 문장이다', pending: 99 },
      ],
    },
    READY,
    rows,
  );
  assert.deepEqual([diffs[0].prd, diffs[0].pending], ['', 0]);
});

test('앞 리뷰의 다른 점은 풀렸다고 한 것만 빠지고, 다시 적어도 겹치지 않는다', () => {
  const other = { ...DIFF, id: 'CHAT-06', prd: '하루 30번까지 묻는다' };
  const prepared = { ...READY, previous: fromMarker(toMarker([DIFF, other])) };
  const { diffs } = mergeDiffs(
    {
      diffs: [other],
      previous: [
        { number: 1, state: '풀림', why: '200자로 고침' },
        { number: 2, state: '그대로', why: '아직' },
      ],
    },
    prepared,
    rows,
  );
  assert.deepEqual(
    diffs.map((diff) => diff.id),
    ['CHAT-06'],
  );
  assert.equal(mergeDiffs({}, prepared, rows).diffs.length, 2);
  // 닫힌 spec PR 은 "바뀌는 중"에서 뺀다
  const closed = { ...READY, previous: [{ ...DIFF, pending: 83 }] };
  assert.equal(mergeDiffs({}, closed, rows).diffs[0].pending, 0);
});

test('망가진 표시는 빈 목록으로 읽는다', () => {
  assert.deepEqual(fromMarker('<!-- prd-diffs: 그냥글 -->'), []);
  assert.deepEqual(fromMarker('<!-- prd-diffs: aGVsbG8= -->'), []);
  assert.deepEqual(fromMarker(undefined), []);
});

test('요약 — 있음 · 없음 · 대조 안 함이 서로 다르게 보인다', () => {
  const show = (over) =>
    formatPrd({
      prd: { compared: true, ids: ['CHAT-06'] },
      prepared: READY,
      diffs: [],
      dropped: 0,
      rows,
      ...over,
    });
  const list = show({ diffs: [{ ...DIFF, now: 'a|b\n<!-- x -->' }] });
  assert.match(list, /PRD 와 다른 점 1/);
  assert.match(
    list,
    /^- \*\*IMPORT-01 · PRD 와 다름\*\* \(웹\) — a\|b x `apps/m,
  );
  assert.doesNotMatch(list, /\| --- \||200자까지다/);
  assert.equal(show(), '**PRD 와 다른 점**: 없음 (본 ID: CHAT-06)');
  assert.match(
    show({ prepared: { ...READY, skipped: 'PRD 를 받지 못함' }, prd: null }),
    /대조 안 함 — PRD 를 받지 못함/,
  );
  assert.match(
    show({
      prd: { compared: false, reason: '빌드 설정만 바뀜' },
      diffs: [DIFF],
    }),
    /다른 점 1[\s\S]*이번 커밋분은 대조 안 함 — 빌드 설정만 바뀜/,
  );
  // 대조했다는 답도 이유도 없으면 "없음"으로 보이지 않는다
  assert.match(show({ prd: null }), /대조 안 함/);
});

test('열린 spec PR 은 같은 요구사항의 줄만, 결정 기록은 빼고 넘긴다', () => {
  const head = PRD.replace('200자', '500자')
    .replace('하루 30번', '하루 50번')
    .replace('100자', '90자');
  assert.deepEqual(pendingLines(PRD, head, ['IMPORT-01'], ['IMPORT']), [
    '- - 메모는 200자까지다',
    '+ - 메모는 500자까지다',
  ]);
  assert.equal(pendingLines(PRD, head, [], []).length, 4);
  // 표의 줄은 굵은 제목의 ID 로 묶는다
  const table = PRD.replace('열어 주세요', '켜 주세요');
  assert.equal(pendingLines(PRD, table, ['IMPORT-07'], ['IMPORT']).length, 2);
  assert.match(
    pendingText([
      { number: 1, title: 'x', lines: ['a'.repeat(7999), 'bb', 'c'] },
    ]),
    /뒤 2줄 줄임/,
  );
});

test('결과 파일에서 요약 절까지 — 키 모양은 숨긴 표시에서도 가린다', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'prd-'));
  const key = 'sk-ant-api03-abcdefghijkl';
  writeFileSync(`${dir}/prd.json`, JSON.stringify(READY));
  writeFileSync(`${dir}/prd-source.md`, PRD);
  const result = {
    prd: {
      compared: true,
      diffs: [{ ...DIFF, now: `키 ${key}` }],
      previous: [],
    },
  };
  assert.doesNotMatch(prdReview(result, { dir }).section, /sk-ant/);
  const [saved] = fromMarker(readFileSync(`${dir}/prd-marker.txt`, 'utf8'));
  assert.equal(saved.now, '키 [가림]');
});

test('다른 점의 줄 번호가 diff 파일의 것이면 실제 줄로 바꾸고, 못 찾으면 파일만 가리킨다', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'prd-'));
  // 이 레포에 있는 짧은 파일을 가리킨다 — 파일보다 큰 번호만 diff 줄로 본다
  const file = '.nvmrc';
  const head = [`diff --git a/${file} b/${file}`, `+++ b/${file}`];
  const filler = Array.from({ length: 50 }, () => '-x');
  writeFileSync(
    `${dir}/review.diff`,
    [...head, '@@ -1,50 +1,1 @@', ...filler, '+22'].join('\n'),
  );
  writeFileSync(`${dir}/prd.json`, JSON.stringify(READY));
  writeFileSync(`${dir}/prd-source.md`, PRD);
  const show = (line) =>
    prdReview(
      { prd: { compared: true, diffs: [{ ...DIFF, path: file, line }] } },
      { dir },
    ).section;
  assert.match(show(54), /`\.nvmrc:1`/);
  assert.match(show(900), /`\.nvmrc`/);
  // 폴더를 가리켜도 던지지 않는다
  assert.match(
    prdReview(
      { prd: { compared: true, diffs: [{ ...DIFF, path: 'scripts' }] } },
      { dir },
    ).section,
    /다른 점 1/,
  );
});

test('PRD 쪽 파일이 망가져도 리뷰 요약은 나가고, 옛 목록을 덮어쓰지 않는다', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'prd-'));
  writeFileSync(`${dir}/prd.json`, '{망가짐');
  assert.match(prdReview({ prd: null }, { dir }).section, /대조 안 함/);
  assert.equal(existsSync(`${dir}/prd-marker.txt`), false);
});

test('준비가 안 됐으면 리뷰어에게 PRD 이야기를 하지 않고, 앞 리뷰의 것은 번호로 넘긴다', () => {
  assert.deepEqual(prdPrompt({ skipped: 'PRD 를 받지 못함' }), []);
  assert.match(
    prdPrompt({ ...READY, previous: [DIFF] }).join('\n'),
    /1\. IMPORT-01 · PRD 와 다름/,
  );
});

test('다른 점마다 줄 댓글 하나 — PRD 문장 · 링크 · 정할 것을 싣고, 이미 단 것은 다시 달지 않는다', () => {
  const inTable = {
    ...DIFF,
    id: 'IMPORT-07',
    prd: '로그인 풀림 | "CheckOut 앱을 열어 주세요"를 보여 준다',
    line: 40,
    pending: 83,
  };
  const context = { prepared: READY, rows, diffs: [DIFF, inTable] };
  const lines = new Map([[DIFF.path, new Set([2, 3, 9])]]);
  const { comments, unplaced } = prdComments(context, lines, []);
  assert.deepEqual(
    comments.map(({ path: file, line, side }) => [file, line, side]),
    [
      [DIFF.path, 3, 'RIGHT'],
      [DIFF.path, 9, 'RIGHT'], // 40번 줄은 diff 밖 → 같은 파일의 가까운 줄
    ],
  );
  assert.deepEqual(unplaced, []);
  const [first, second] = comments.map((comment) => comment.body);
  assert.match(first, /질문 · PRD 와 다름 · IMPORT-01\*\* — 메모를 300자까지/);
  assert.match(first, /PRD\.md\?plain=1#L6\)\)\n> 메모는 200자까지다/);
  assert.match(first, /\*\*정할 것\*\*/);
  assert.doesNotMatch(first, /\*\*위치\*\*/);
  assert.match(second, /> 로그인 풀림 — "CheckOut/);
  assert.match(second, /\*\*위치\*\* `[^`]+:40`/);
  assert.match(second, /\*\*바뀌는 중\*\*.*\[spec #83\]/);
  // 다음 리뷰 — 줄이 밀려도 같은 다른 점이다
  const moved = { ...context, diffs: [{ ...DIFF, line: 9 }, inTable] };
  const again = prdComments(moved, lines, comments);
  assert.deepEqual(again, { comments: [], unplaced: [] });
});

test('줄 댓글을 달 수 없는 다른 점은 요약에 PRD 문장까지 적는다', () => {
  const context = {
    prd: { compared: true },
    prepared: READY,
    rows,
    diffs: [DIFF, { ...DIFF, id: 'CHAT-06', path: '', line: 0 }],
    dropped: 0,
  };
  const { comments, unplaced } = prdComments(context, new Map(), []);
  assert.deepEqual([comments.length, unplaced.length], [0, 2]);
  const text = formatPrd({ ...context, unplaced });
  assert.equal(text.match(/^ {2}> 메모는 200자까지다$/gm).length, 2);
});

test('지적이 없어도 PRD 와 다른 점이 있으면 요약 첫 줄에 보인다', () => {
  const result = { findings: [], scope: 'x', checked: '' };
  assert.match(
    formatSummary(result, new Set(), 2),
    /^\*\*지적 없음\*\* · PRD 와 다른 점 2\n/,
  );
});

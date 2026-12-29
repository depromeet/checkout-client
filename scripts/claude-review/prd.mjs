// PRD 대조 — 리뷰어가 읽을 PRD 를 준비하고(prepare), 리뷰어가 낸 "PRD 와 다른 점"을 원문과 맞춰 줄 댓글과 요약에 싣는다. 결정 기록 0005.
//
//   node scripts/claude-review/prd.mjs prepare   # .claude-review/review.diff → prd.md · prd-all.md · prd-pending.md · pr-body.md · prd.json
//
// 리뷰어에게는 읽기 도구만 준다(웹 없음). 그래서 PRD(기획 레포 checkout-spec, 공개)는 여기서 미리 받는다.
// 어느 단계가 실패해도 리뷰는 그대로 돈다 — prd.json 에 이유를 적고 요약에 "대조 안 함"으로 보인다.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const DIR = '.claude-review';
const SPEC = 'depromeet/checkout-spec';
/** 열린 spec PR 에서 넘길 줄의 상한(글자) — 큰 PR 하나가 입력을 다 차지하지 않게 */
const PENDING_LIMIT = 8000;

export const PRD_KINDS = [
  'PRD 와 다름',
  'PRD 에 없음',
  'PRD 에 있는데 안 함',
  '결정 필요 · 범위 밖을 만듦',
];
const NO_QUOTE_KIND = 'PRD 에 없음';
const SOLVED = '풀림';
export const PRD_STATES = ['그대로', SOLVED, '확인 못 함'];
export const PRD_SIDES = ['웹', '앱', '둘 다'];

const ID = /\b(IMPORT|PROCESS|INSIGHT|CHAT|COMMON)-\d{2}\b/g;
const idsIn = (text) => [...new Set(text.match(ID) ?? [])];
const prefixOf = (id) => id.split('-')[0];

// ── PRD 읽기 ─────────────────────────────────────────────

/** 줄마다 어느 절 · 요구사항 · 묶음에 있는지와 결정 기록(<details>)인지 */
export function parsePrd(text) {
  const rows = [];
  let section = '';
  let id = '';
  let group = [];
  let log = false;
  text.split('\n').forEach((line, index) => {
    const heading = /^(#{2,4}) (?:(\d+(?:-\d+)?)\. )?(.*)/.exec(line);
    if (heading) {
      if (heading[1].length < 4) section = heading[2] ?? heading[3];
      id = '';
      group = [];
    }
    // "**앱 공유 시트 (IMPORT-07)**" 처럼 굵은 줄 하나가 아래 표의 제목이다
    else if (/^\*\*[^*]+\*\*/.test(line)) {
      id = '';
      group = idsIn(line);
    }
    if (line.includes('<details>')) log = true;
    const item = /^- \*\*([A-Z]+-\d{2})\*\*/.exec(line);
    if (item) id = item[1];
    else if (/^\S/.test(line)) id = '';
    rows.push({ line: index + 1, text: line, section, id, group, log });
    if (line.includes('</details>')) log = false;
  });
  return rows;
}

/** 요구사항 앞말(IMPORT …) → 그 요구사항이 정의된 절 */
function sectionsByPrefix(rows) {
  const map = new Map();
  for (const row of rows) {
    if (row.id && !row.log && !map.has(prefixOf(row.id)))
      map.set(prefixOf(row.id), row.section);
  }
  return map;
}

// ── 바뀐 파일 → 기능 ─────────────────────────────────────

/** 사용자가 쓰는 코드 — 여기가 하나도 안 바뀐 PR(문서 · CI · 스크립트)은 대조하지 않는다 */
const PRODUCT =
  /^(apps\/web\/(src|public)\/|apps\/mobile\/|packages\/shared\/)/;
const NOT_PRODUCT = /\.(test|spec|stories)\.[jt]sx?$|\.md$/;

/** 폴더 → 요구사항 앞말. 여기 없는 기능 폴더 · 공용 컴포넌트 · 앱 셸은 짝이 분명하지 않은 것으로 본다 */
const FOLDERS = [
  [/^apps\/web\/src\/(features|app)\/import\//, ['IMPORT', 'PROCESS']],
  [/^apps\/web\/src\/(features|app)\/collection\//, ['INSIGHT', 'PROCESS']],
  [/^apps\/web\/src\/(features|app)\/chat\//, ['CHAT']],
  [
    /^apps\/web\/src\/features\/(auth|consent|member|mypage|navigation)\//,
    ['COMMON'],
  ],
  [
    /^apps\/web\/src\/app\/(auth|login|signup|mypage|ai-consent|privacy-policy|terms)\//,
    ['COMMON'],
  ],
  [/^apps\/mobile\/src\/features\/share\//, ['IMPORT', 'COMMON']],
];
const UNCLEAR =
  /^(apps\/web\/src\/(features|components|app)\/|apps\/mobile\/|packages\/shared\/)/;

/**
 * 이번 PR 이 닿는 요구사항 앞말. null 이면 대조할 코드가 없음, 빈 배열이면 PRD 전체.
 * 본문에 ID 가 있으면 ID 와 폴더를 합친다. ID 가 없는데 짝이 분명하지 않은 폴더가 섞였으면 전체를 본다.
 */
export function targetPrefixes(files, bodyIds) {
  const product = files.filter(
    (file) => PRODUCT.test(file) && !NOT_PRODUCT.test(file),
  );
  if (product.length === 0) return null;
  const found = new Set(bodyIds.map(prefixOf));
  let unclear = false;
  for (const file of product) {
    const hit = FOLDERS.find(([pattern]) => pattern.test(file));
    if (hit) hit[1].forEach((prefix) => found.add(prefix));
    else if (UNCLEAR.test(file)) unclear = true;
  }
  return unclear && bodyIds.length === 0 ? [] : [...found];
}

/** diff 에 나온 파일 경로(지운 파일 포함) */
export function changedFiles(diff) {
  const files = new Set();
  for (const line of diff.split('\n')) {
    const match = /^(?:\+\+\+ b|--- a)\/(.+)$/.exec(line);
    if (match) files.add(match[1]);
  }
  return [...files];
}

/** 결정 기록을 빼고 고른 절 + 늘 보는 절(공통 조건 · 범위 밖 · 열린 질문). prefixes 가 비면 전체 */
export function selectPrd(rows, prefixes) {
  const body = rows.filter((row) => !row.log);
  const bySection = sectionsByPrefix(rows);
  const wanted = new Set(
    prefixes.map((prefix) => bySection.get(prefix)).filter(Boolean),
  );
  if (wanted.size === 0) return { text: toText(body), sections: [] };
  const sections = [...wanted].sort();
  const always = ['4-6', '5', '6'];
  return {
    text: toText(
      body.filter(
        (row) => wanted.has(row.section) || always.includes(row.section),
      ),
    ),
    sections,
  };
}
const toText = (rows) => rows.map((row) => row.text).join('\n');

// ── 열린 spec PR ─────────────────────────────────────────

/** 열린 spec PR 이 PRD 본문에서 바꾸는 줄 가운데 이번 PR 과 같은 요구사항(ID 가 없으면 같은 절)의 것 */
export function pendingLines(baseText, headText, ids, prefixes) {
  const base = parsePrd(baseText);
  const head = parsePrd(headText);
  const has = (rows) => new Set(rows.map((row) => row.text.trim()));
  const baseSet = has(base);
  const headSet = has(head);
  const bySection = sectionsByPrefix(head);
  const wanted = new Set(prefixes.map((prefix) => bySection.get(prefix)));
  const related = (row) => {
    if (ids.length > 0)
      return (
        ids.includes(row.id) ||
        ids.some((id) => row.group.includes(id) || row.text.includes(id))
      );
    return prefixes.length === 0 || wanted.has(row.section);
  };
  const pick = (rows, other) =>
    rows.filter(
      (row) =>
        !row.log &&
        row.text.trim() &&
        !other.has(row.text.trim()) &&
        related(row),
    );
  return [
    ...pick(base, headSet).map((row) => `- ${row.text.trim()}`),
    ...pick(head, baseSet).map((row) => `+ ${row.text.trim()}`),
  ];
}

// ── 앞 리뷰에서 찾은 것 ──────────────────────────────────

const MARKER = /<!-- prd-diffs: ([A-Za-z0-9+/=]*) -->/;

/** 다른 점을 요약 댓글에 숨겨 두는 줄 — 다음 리뷰(추가 커밋분만 본다)가 이어받는다 */
export const toMarker = (diffs) =>
  `<!-- prd-diffs: ${Buffer.from(JSON.stringify(diffs)).toString('base64')} -->`;

export function fromMarker(comment) {
  const encoded = MARKER.exec(comment ?? '')?.[1];
  if (!encoded) return [];
  try {
    const diffs = JSON.parse(Buffer.from(encoded, 'base64').toString('utf8'));
    return Array.isArray(diffs)
      ? diffs.filter((diff) => PRD_KINDS.includes(diff?.kind))
      : [];
  } catch {
    return [];
  }
}

// ── 결과 ────────────────────────────────────────────────

const plain = (text) =>
  text
    .replace(/[*`\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** 인용이 PRD 본문(결정 기록 말고)에 그대로 있으면 줄 번호, 없으면 null. `…` 로 줄인 인용은 조각이 한 줄에 다 있어야 한다 */
export function quoteLine(rows, quote) {
  const parts = plain(quote ?? '')
    .replace(/^[-+|"“\s]+|[|"”\s]+$/g, '')
    .split(/…|\.\.\./)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.join('').length < 6) return null;
  return (
    rows.find((row) => {
      if (row.log) return false;
      const text = plain(row.text);
      return parts.every((part) => text.includes(part));
    })?.line ?? null
  );
}

const sameDiff = (a, b) =>
  a.kind === b.kind &&
  a.id === b.id &&
  (a.prd || b.prd
    ? plain(a.prd ?? '') === plain(b.prd ?? '')
    : a.path === b.path && a.now === b.now);

/** 인용이 열린 spec PR 에 들어올 줄(+)에 있으면 그 PR 번호. 리뷰어가 적은 번호를 먼저 본다 */
function specWithQuote(specPrs, quote, pending) {
  const inOrder = [...specPrs].sort(
    (a, b) => Number(b.number === pending) - Number(a.number === pending),
  );
  return inOrder.find((pr) =>
    quoteLine(
      (pr.lines ?? [])
        .filter((text) => text.startsWith('+ '))
        .map((text) => ({ text, line: 1, log: false })),
      quote,
    ),
  )?.number;
}

/**
 * 리뷰어가 낸 다른 점을 원문과 맞추고 앞 리뷰의 것과 합친다.
 * PRD 에도 열린 spec PR 에도 없는 인용은 싣지 않는다(지어낸 문장).
 * 인용이 빈 것은 PRD 보다 먼저 만든 기능일 수 있다(#381) — 열린 spec PR 번호가 있으면 싣는다. 앞 리뷰의 것은 리뷰어가 풀렸다고 한 것만 뺀다.
 */
export function mergeDiffs(prd, prepared, rows) {
  const previous = prepared.previous ?? [];
  const solved = new Set(
    (prd.previous ?? [])
      .filter((item) => item.state === SOLVED)
      .map((item) => item.number),
  );
  const openPrs = new Set((prepared.specPrs ?? []).map((pr) => pr.number));
  const kept = previous
    .filter((_, index) => !solved.has(index + 1))
    // 그사이 닫힌 spec PR 을 "바뀌는 중"으로 두지 않는다. 이번에 못 읽었으면(준비 안 됨) 그대로 둔다
    .map((diff) =>
      prepared.skipped || openPrs.has(diff.pending)
        ? diff
        : { ...diff, pending: 0 },
    );
  const added = [];
  let dropped = 0;
  for (const diff of prd.diffs ?? []) {
    const found = quoteLine(rows, diff.prd);
    const fromSpec = found
      ? undefined
      : specWithQuote(prepared.specPrs ?? [], diff.prd, diff.pending);
    const open = openPrs.has(diff.pending);
    const ahead = open && !plain(diff.prd ?? '');
    if (!found && !fromSpec && !ahead && diff.kind !== NO_QUOTE_KIND) {
      dropped += 1;
      continue;
    }
    const next = {
      ...diff,
      prd: found || fromSpec ? diff.prd.replace(/^[\s|+-]+|[\s|]+$/g, '') : '',
      pending: fromSpec ?? (open ? diff.pending : 0),
      fromSpec: Boolean(fromSpec),
    };
    if (![...kept, ...added].some((other) => sameDiff(other, next)))
      added.push(next);
  }
  return { diffs: [...kept, ...added], dropped };
}

const oneLine = (text) =>
  String(text ?? '')
    .replace(/<!--|-->/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** 같은 다른 점인지 알아보는 표시 — 줄 댓글에 숨겨 두고, 커밋을 더 올려도 다시 달지 않는다(sameDiff 와 같은 기준) */
const threadMark = (diff) => {
  const same = plain(diff.prd ?? '') || `${diff.path} ${diff.now}`;
  const hash = createHash('sha256')
    .update(JSON.stringify([diff.kind, diff.id, same]))
    .digest('hex');
  return `<!-- prd-diff: ${hash.slice(0, 16)} -->`;
};

const whereOf = (diff) =>
  diff.path
    ? `\`${oneLine(diff.path)}${diff.line > 0 ? `:${diff.line}` : ''}\``
    : '';

/** PRD 문장이 어디 있는지 — 원문 줄 링크, 들어올 spec PR, 그사이 바뀜 */
function quoteSource(diff, { prepared, rows }) {
  const line = quoteLine(rows, diff.prd);
  if (line)
    return ` ([${line}줄](https://github.com/${SPEC}/blob/${prepared.sha}/PRD.md?plain=1#L${line}))`;
  if (diff.fromSpec && diff.pending)
    return ` (spec #${diff.pending} 에 들어올 문장)`;
  return rows.length > 0 ? ' (그사이 PRD 문장이 바뀜)' : '';
}

/** 다른 점 하나의 내용 — PRD 문장과 바꾸는 중인 spec PR */
function diffDetails(diff, context) {
  const parts = [];
  if (diff.prd) {
    // PRD 표에서 옮긴 줄은 칸 사이의 | 가 그대로 보이지 않게 잇는다
    const quote = oneLine(diff.prd).replace(/\s*\|\s*/g, ' — ');
    parts.push(`**PRD**${quoteSource(diff, context)}\n> ${quote}`);
  }
  if (diff.pending)
    parts.push(
      `**바뀌는 중** 이 부분을 [spec #${diff.pending}](https://github.com/${SPEC}/pull/${diff.pending}) 이 고치고 있다.`,
    );
  return parts;
}

/** 다른 점의 줄 댓글 본문 — 지금 코드 → PRD 문장 → 정할 것 */
export function formatPrdComment(diff, line, context) {
  const id = oneLine(diff.id);
  return [
    `**⚪ 질문 · ${diff.kind}${id ? ` · ${id}` : ''}** — ${oneLine(diff.now)}`,
    ...diffDetails(diff, context),
    ...(diff.line === line ? [] : [`**위치** ${whereOf(diff)}`]),
    '**정할 것** PRD 를 고칠지 코드를 고칠지 정해 답글로 남긴다.',
    threadMark(diff),
  ].join('\n\n');
}

/**
 * 다른 점마다 줄 댓글을 만든다. 이미 단 것은 건너뛴다.
 * diff 밖 줄에는 GitHub 가 댓글을 받지 않아 같은 파일의 가장 가까운 줄에 단다. 파일이 diff 에 없으면 unplaced 로 돌려준다.
 */
export function prdComments(context, lines, existing) {
  const comments = [];
  const unplaced = [];
  for (const diff of context.diffs) {
    const mark = threadMark(diff);
    if (existing.some((comment) => comment.body?.includes(mark))) continue;
    const [line] = [...(lines.get(diff.path) ?? [])].sort(
      (a, b) => Math.abs(a - diff.line) - Math.abs(b - diff.line),
    );
    if (line)
      comments.push({
        path: diff.path,
        line,
        side: 'RIGHT',
        body: formatPrdComment(diff, line, context),
      });
    else unplaced.push(diff);
  }
  return { comments, unplaced };
}

/** 요약 댓글의 "PRD 와 다른 점" 절 — 자세한 내용은 줄 댓글에 있고, 줄 댓글을 못 단 것(unplaced)만 여기에 다 적는다 */
export function formatPrd({
  prd,
  prepared,
  diffs,
  dropped,
  rows,
  unplaced = [],
}) {
  const skipped =
    prepared.skipped ||
    (prd?.compared ? '' : prd?.reason || '리뷰어가 결과를 내지 않음');
  const lines = [];
  if (diffs.length > 0) {
    lines.push(
      `**PRD 와 다른 점 ${diffs.length}** — PRD 를 고칠지 코드를 고칠지 하나씩 정해 답글로 남긴다`,
      '',
      ...diffs.map((diff) => {
        const id = oneLine(diff.id);
        const where = whereOf(diff);
        const head = `- **${id ? `${id} · ` : ''}${diff.kind}** (${diff.side}) — ${oneLine(diff.now)}${where ? ` ${where}` : ''}`;
        if (!unplaced.includes(diff)) return head;
        return [
          `${head} · 줄 댓글을 달 수 없어 여기에 적는다`,
          ...diffDetails(diff, { prepared, rows }),
        ]
          .join('\n\n')
          .replace(/\n(?=.)/g, '\n  ');
      }),
    );
    if (skipped)
      lines.push(
        '',
        `이번 커밋분은 대조 안 함 — ${oneLine(skipped)}. 위는 앞 리뷰에서 찾은 것이다.`,
      );
  } else if (skipped) {
    lines.push(`**PRD 와 다른 점**: 대조 안 함 — ${oneLine(skipped)}`);
  } else {
    const ids = (prd?.ids ?? []).map(oneLine).join(' · ');
    lines.push(`**PRD 와 다른 점**: 없음${ids ? ` (본 ID: ${ids})` : ''}`);
  }
  if (dropped > 0)
    lines.push(
      '',
      `PRD 와 열린 spec PR 에서 인용을 찾지 못해 뺀 것 ${dropped}개.`,
    );
  return lines.join('\n');
}

// ── 준비 ────────────────────────────────────────────────

async function get(url, { json = true } = {}) {
  const token = process.env.GH_TOKEN;
  const response = await fetch(url, {
    headers: {
      accept: json
        ? 'application/vnd.github+json'
        : 'application/vnd.github.raw+json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return json ? response.json() : response.text();
}
const api = (path) => get(`https://api.github.com/repos/${path}`);
const prdAt = (ref) =>
  get(`https://api.github.com/repos/${SPEC}/contents/PRD.md?ref=${ref}`, {
    json: false,
  });

const comments = async (repo, pr) => {
  const all = [];
  for (let page = 1; ; page += 1) {
    const rows = await api(
      `${repo}/issues/${pr}/comments?per_page=100&page=${page}`,
    );
    all.push(...rows);
    if (rows.length < 100) return all;
  }
};

/** 앞 리뷰의 다른 점 — 우리 워크플로(github-actions)가 쓴 댓글만 믿는다 */
async function previousDiffs(repo, pr) {
  const own = (await comments(repo, pr)).find(
    (comment) =>
      comment.user?.login === 'github-actions[bot]' &&
      comment.body?.startsWith('<!-- claude-review -->'),
  );
  return fromMarker(own?.body);
}

/** 열린 spec PR 가운데 PRD 본문의 관련 줄을 바꾸는 것 */
async function openSpecChanges(ids, prefixes) {
  const found = [];
  for (const pr of await api(`${SPEC}/pulls?state=open&per_page=50`)) {
    try {
      const { merge_base_commit: base } = await api(
        `${SPEC}/compare/main...${pr.head.sha}`,
      );
      const [before, after] = await Promise.all([
        prdAt(base.sha),
        prdAt(pr.head.sha),
      ]);
      const lines = pendingLines(before, after, ids, prefixes);
      if (lines.length > 0)
        found.push({ number: pr.number, title: pr.title, lines });
    } catch (error) {
      console.log(`spec #${pr.number} 을 읽지 못함 — ${error.message}`);
    }
  }
  return found;
}

export function pendingText(changes) {
  return changes
    .map(({ number, title, lines }) => {
      let size = 0;
      const cut = lines.findIndex(
        (line) => (size += line.length) > PENDING_LIMIT,
      );
      const shown = cut < 0 ? lines : lines.slice(0, cut);
      const rest = lines.length - shown.length;
      return `## spec #${number} ${title}\n${shown.join('\n')}${rest > 0 ? `\n(뒤 ${rest}줄 줄임)` : ''}`;
    })
    .join('\n\n');
}

/** ref · specChanges 는 지난 PR 을 그때의 PRD 로 시험할 때만 넘긴다 */
export async function prepare({
  repo,
  pr,
  dir = DIR,
  ref = 'main',
  specChanges = openSpecChanges,
  previous = previousDiffs,
}) {
  const save = (name, text) => writeFileSync(`${dir}/${name}`, text);
  mkdirSync(dir, { recursive: true });
  const prepared = {
    skipped: '',
    previous: [],
    specPrs: [],
    sections: [],
    sha: '',
  };
  const done = () => {
    save('prd.json', JSON.stringify(prepared, null, 2));
    return prepared;
  };
  try {
    prepared.previous = await previous(repo, pr);
  } catch (error) {
    console.log(`앞 리뷰를 읽지 못함 — ${error.message}`);
    // 이어받을 것을 모르는 채로 덮어쓰지 않게 — 워크플로가 옛 표시를 그대로 둔다
    prepared.previousUnknown = true;
  }
  const files = changedFiles(readFileSync(`${dir}/review.diff`, 'utf8'));
  let body = '';
  try {
    body = (await api(`${repo}/pulls/${pr}`)).body ?? '';
  } catch (error) {
    console.log(`PR 본문을 읽지 못함 — ${error.message}`);
  }
  save('pr-body.md', body);
  const ids = idsIn(body);
  const prefixes = targetPrefixes(files, ids);
  if (prefixes === null) {
    prepared.skipped = '앱 · 웹 코드가 바뀌지 않음';
    return done();
  }
  let source;
  try {
    prepared.sha = (await api(`${SPEC}/commits/${ref}`)).sha;
    source = await prdAt(prepared.sha);
  } catch (error) {
    console.log(`PRD 를 받지 못함 — ${error.message}`);
    prepared.skipped = 'PRD 를 받지 못함';
    return done();
  }
  const rows = parsePrd(source);
  const { text, sections } = selectPrd(rows, prefixes);
  prepared.sections = sections;
  save('prd-source.md', source);
  save('prd.md', text);
  save('prd-all.md', selectPrd(rows, []).text);
  let changes = [];
  try {
    changes = await specChanges(ids, prefixes);
  } catch (error) {
    console.log(`열린 spec PR 을 읽지 못함 — ${error.message}`);
  }
  prepared.specPrs = changes;
  save('prd-pending.md', pendingText(changes));
  return done();
}

/** 준비 결과 읽기 — 준비 단계가 실패했으면 대조 안 함 */
export function readPrepared(dir = DIR) {
  try {
    return JSON.parse(readFileSync(`${dir}/prd.json`, 'utf8'));
  } catch {
    return {
      skipped: 'PRD 준비 단계가 실패함',
      previous: [],
      specPrs: [],
      previousUnknown: true,
    };
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (process.argv[2] !== 'prepare') throw new Error('prepare');
  const prepared = await prepare({
    repo: process.env.REPO,
    pr: process.env.PR,
  });
  console.log(
    prepared.skipped
      ? `PRD 대조 안 함 — ${prepared.skipped}`
      : `PRD ${prepared.sha.slice(0, 7)} · 절 ${prepared.sections.join(' · ') || '전체'} · 바꾸는 중인 spec PR ${prepared.specPrs.map((pr) => `#${pr.number}`).join(' ') || '없음'} · 앞 리뷰의 다른 점 ${prepared.previous.length}`,
  );
}

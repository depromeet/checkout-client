// Claude 리뷰 — Agent SDK 로 리뷰하고(review), 지적을 PR 줄 댓글로 단다(post). 결정 기록 0005.
// 두 단계를 나눈 이유: review 는 API 키만, post 는 GitHub 토큰만 받는다.
//
//   node scripts/claude-review/review.mjs review   # .claude-review/review.diff → .claude-review/result.json
//   node scripts/claude-review/review.mjs post     # result.json → PR 리뷰 하나(줄 댓글들)
//
// SDK 는 이 폴더의 package.json · pnpm-lock.yaml 로만 설치한다(워크스페이스 밖 — 플랫폼별 실행 파일이 커서
// 팀원 설치에 섞지 않는다). 로컬: pnpm install --dir scripts/claude-review --ignore-workspace --frozen-lockfile

import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import {
  formatPrd,
  mergeDiffs,
  parsePrd,
  prdComments,
  PRD_KINDS,
  PRD_SIDES,
  PRD_STATES,
  readPrepared,
  toMarker,
} from './prd.mjs';

const DIR = '.claude-review';
const SEVERITIES = ['필수', '제안', '질문'];

// 모델은 칸만 채우고, 댓글 모양은 formatFinding 이 정한다 — 매번 같은 모양으로 읽히게
const SCHEMA = {
  type: 'object',
  properties: {
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '레포 기준 파일 경로' },
          line: {
            type: 'integer',
            description: '바뀐 파일의 실제 줄 번호(diff 의 + 쪽)',
          },
          severity: { type: 'string', enum: SEVERITIES },
          kind: {
            type: 'string',
            description:
              '`결함` 또는 장부 번호와 이름(`C-13 컴포넌트는 파일당 하나`)',
          },
          title: {
            type: 'string',
            description:
              '무슨 일이 생기나 — 사람이 겪는 결과 한 문장. 코드 · 정규식 없이',
          },
          repro: {
            type: 'string',
            description: '재현 입력(명령 · 코드 그대로). 없으면 빈 문자열',
          },
          happens: {
            type: 'string',
            description:
              '그 입력이면 실제로 어떻게 되나 한 문장. 없으면 빈 문자열',
          },
          cause: {
            type: 'string',
            description: '원인 한 문장 — 코드 · 정규식 없이 동작으로',
          },
          fix: { type: 'string', description: '고치는 법 한두 문장' },
          fixCode: {
            type: 'string',
            description:
              '고친 코드나 더할 시험(그대로 붙일 수 있게). 없으면 빈 문자열',
          },
        },
        required: [
          'path',
          'line',
          'severity',
          'kind',
          'title',
          'repro',
          'happens',
          'cause',
          'fix',
          'fixCode',
        ],
      },
    },
    scope: {
      type: 'string',
      description: '본 범위 한 문장(무엇을 어떤 순서로 봤나)',
    },
    checked: {
      type: 'string',
      description: '지적은 아니지만 확인한 것 한두 문장. 없으면 빈 문자열',
    },
  },
  required: ['findings', 'scope', 'checked'],
};

// PRD 대조 칸 — 준비가 된 PR 에만 더한다(지시문 "PRD 와 다른 점")
const PRD_SCHEMA = {
  type: 'object',
  properties: {
    compared: {
      type: 'boolean',
      description: '사용자가 겪는 동작 · 문구가 바뀌어 PRD 와 대조했으면 true',
    },
    reason: {
      type: 'string',
      description: '대조하지 않은 이유 한 문장. 대조했으면 빈 문자열',
    },
    ids: {
      type: 'array',
      items: { type: 'string' },
      description: '실제로 대조한 요구사항 ID',
    },
    diffs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: '요구사항 ID. 가리킬 ID 가 없으면 빈 문자열',
          },
          kind: { type: 'string', enum: PRD_KINDS },
          prd: {
            type: 'string',
            description:
              'PRD 한 줄에서 그대로 옮긴 문장(고치거나 잇지 않는다). PRD 에 없고 prd-pending.md 의 + 줄에만 있으면 그 줄을 옮긴다. PRD 에 없음이면 빈 문자열',
          },
          path: {
            type: 'string',
            description:
              '레포 기준 파일 경로. 이번 diff 에서 그 동작을 바꾼 파일. 가리킬 코드가 없으면 빈 문자열',
          },
          line: {
            type: 'integer',
            description:
              '바뀐 파일의 실제 줄 번호(diff 의 + 쪽). 이 줄에 댓글이 달린다. 없으면 0',
          },
          now: {
            type: 'string',
            description: '지금 코드가 하는 동작 · 보여 주는 문구 한 문장',
          },
          side: { type: 'string', enum: PRD_SIDES },
          pending: {
            type: 'integer',
            description:
              '이 PRD 문장을 바꾸는 중인 spec PR 번호(prd-pending.md 에 있는 것만). 없으면 0',
          },
        },
        required: [
          'id',
          'kind',
          'prd',
          'path',
          'line',
          'now',
          'side',
          'pending',
        ],
      },
    },
    previous: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          number: { type: 'integer', description: '앞 리뷰 목록의 번호' },
          state: { type: 'string', enum: PRD_STATES },
          why: {
            type: 'string',
            description: '지금 코드가 어떤지 한 문장(그 파일을 열어 보고)',
          },
        },
        required: ['number', 'state', 'why'],
      },
      description: '앞 리뷰 목록의 모든 번호를 하나씩. 목록이 없으면 빈 배열',
    },
  },
  required: ['compared', 'reason', 'ids', 'diffs', 'previous'],
};

/** 리뷰어에게 주는 PRD 대조 안내 — 준비가 안 됐으면 비어 있다 */
export function prdPrompt(prepared) {
  if (prepared.skipped) return [];
  return [
    `PRD 대조(지시문 "PRD 와 다른 점"): ${DIR}/prd.md (이번 PR 과 관련된 절) · ${DIR}/prd-all.md (전체, 찾기용) · ${DIR}/pr-body.md (PR 본문)`,
    prepared.specPrs.length > 0
      ? `PRD 를 바꾸는 중인 spec PR 의 줄: ${DIR}/prd-pending.md — 아직 병합되지 않았다. 코드가 이 줄과 맞아도 지금 PRD 와 다르면 적는다`
      : 'PRD 를 바꾸는 중인 spec PR 은 없다.',
    ...(prepared.previous.length > 0
      ? [
          '앞 리뷰에서 찾은 PRD 와 다른 점(diffs 에 다시 적지 않는다. 번호마다 그 파일을 열어 보고 prd.previous 에 판정을 적는다):',
          ...prepared.previous.map(
            (diff, index) =>
              `${index + 1}. ${diff.id || '-'} · ${diff.kind} · PRD "${diff.prd}" · ${diff.path}:${diff.line} ${diff.now}`,
          ),
        ]
      : []),
  ];
}

// 공개 댓글에 키가 섞여 나가지 않게 — PR 안 글이 리뷰어에게 환경 변수를 읽어 적으라고 시킬 수 있다.
// 줄 댓글 · 요약뿐 아니라 실패 글(result.json 의 error — 워크플로가 요약 댓글에 붙인다)도 가린다
const SECRET =
  /sk-ant-[\w-]{8,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}/g;
export const redact = (text) => text.replace(SECRET, '[가림]');

const ICON = { 필수: '🔴', 제안: '🟡', 질문: '⚪' };

const fence = (text) => `\`\`\`\n${text.trim()}\n\`\`\``;

/** 지적의 첫 줄 — 중복 확인에도 쓴다 */
export function findingHead(finding) {
  return `**${ICON[finding.severity] ?? ''} ${finding.severity} · ${finding.kind}** — ${finding.title}`;
}

/** 줄 댓글 본문 — 재현 → 원인 → 고치기 */
export function formatFinding(finding) {
  const parts = [findingHead(finding)];
  if (finding.repro?.trim()) {
    parts.push(`**재현**\n${fence(finding.repro)}`);
    if (finding.happens?.trim()) parts.push(finding.happens.trim());
  }
  parts.push(`**원인** ${finding.cause.trim()}`);
  parts.push(`**고치기** ${finding.fix.trim()}`);
  if (finding.fixCode?.trim()) parts.push(fence(finding.fixCode));
  return parts.join('\n\n');
}

/** 요약 댓글 본문 — 결론 한 줄 → 지적 표 → 본 범위 */
export function formatSummary(result, outsidePaths = new Set(), prdCount = 0) {
  const count = (severity) =>
    result.findings.filter((finding) => finding.severity === severity).length;
  const lines = [];
  if (result.findings.length === 0) {
    lines.push(
      `**지적 없음**${prdCount > 0 ? ` · PRD 와 다른 점 ${prdCount}` : ''}`,
    );
  } else {
    const must = count('필수');
    lines.push(
      `**필수 ${must} · 제안 ${count('제안')} · 질문 ${count('질문')}**${must > 0 ? ` — 병합 전에 ${must}건 고칠 것` : ''}`,
      '',
      '| | 무슨 일 | 위치 |',
      '| --- | --- | --- |',
      ...result.findings.map((finding) => {
        const where = `\`${finding.path}:${finding.line}\``;
        const mark = outsidePaths.has(`${finding.path}:${finding.line}`)
          ? ' (diff 밖 — 아래)'
          : '';
        return `| ${ICON[finding.severity] ?? ''} ${finding.severity} | ${finding.title.replaceAll('|', '\\|')} | ${where}${mark} |`;
      }),
    );
    const outside = result.findings.filter((finding) =>
      outsidePaths.has(`${finding.path}:${finding.line}`),
    );
    if (outside.length > 0) {
      lines.push(
        '',
        '<details><summary>diff 밖 줄이라 줄 댓글을 달지 못한 지적</summary>',
        '',
        ...outside.map((finding) => formatFinding(finding)),
        '</details>',
      );
    }
  }
  lines.push('', `본 범위: ${result.scope ?? ''}`);
  if (result.checked?.trim()) lines.push(`확인한 것: ${result.checked.trim()}`);
  return lines.join('\n');
}

/** diff 에서 파일마다 댓글을 달 수 있는 줄(+ 쪽의 추가 · 문맥 줄) */
export function commentableLines(diff) {
  const lines = new Map();
  let file = null;
  let line = 0;
  for (const text of diff.split('\n')) {
    if (text.startsWith('+++ ')) {
      file = text === '+++ /dev/null' ? null : text.slice(6);
      if (file) lines.set(file, new Set());
    } else if (text.startsWith('@@')) {
      line = Number(/\+(\d+)/.exec(text)?.[1] ?? 0);
    } else if (file && (text.startsWith('+') || text.startsWith(' '))) {
      lines.get(file).add(line);
      line += 1;
    }
  }
  return lines;
}

/**
 * diff 파일의 몇 번째 줄인지(1부터)를 그 파일의 실제 줄 번호로 바꾼다. 그 줄이 path 파일의 + 쪽(추가 · 문맥)이 아니면 null.
 * 지시문은 실제 줄 번호를 쓰라고 하지만 모델이 diff 파일의 줄 번호를 내는 일이 되풀이됐다(PR #7) — 그때 줄 댓글을 살린다.
 */
export function fromDiffLine(diff, path, diffLine) {
  let file = null;
  let line = 0;
  const rows = diff.split('\n');
  for (let i = 0; i < rows.length; i += 1) {
    const text = rows[i];
    let mapped = null;
    if (text.startsWith('+++ ')) {
      file = text === '+++ /dev/null' ? null : text.slice(6);
    } else if (text.startsWith('@@')) {
      line = Number(/\+(\d+)/.exec(text)?.[1] ?? 0);
    } else if (file && (text.startsWith('+') || text.startsWith(' '))) {
      mapped = line;
      line += 1;
    }
    if (i + 1 === diffLine) return file === path ? mapped : null;
  }
  return null;
}

/**
 * 지적을 달 줄. diff 안의 실제 줄이면 그대로. 아니면 파일 줄 수보다 큰 번호(실제 줄로는 있을 수 없음)일 때만
 * diff 파일의 줄 번호로 보고 바꾼다 — 바뀌지 않은 줄을 낸 지적이 엉뚱한 줄로 가지 않게. 달 수 없으면 null.
 */
export function placeLine(finding, diffText, lines, fileLength) {
  if (lines.get(finding.path)?.has(finding.line)) return finding.line;
  if (fileLength !== null && finding.line > fileLength)
    return fromDiffLine(diffText, finding.path, finding.line);
  return null;
}

const fileLength = (file) =>
  // 폴더 경로가 와도 던지지 않는다
  statSync(file, { throwIfNoEntry: false })?.isFile()
    ? readFileSync(file, 'utf8').split('\n').length
    : null;

const withPrd = (prepared) =>
  prepared.skipped
    ? SCHEMA
    : {
        ...SCHEMA,
        properties: { ...SCHEMA.properties, prd: PRD_SCHEMA },
        required: [...SCHEMA.required, 'prd'],
      };

async function review() {
  const { query } = await import('@anthropic-ai/claude-agent-sdk');
  const prepared = readPrepared(DIR);
  const prompt = [
    '.github/claude-review.md 를 읽고 그대로 리뷰한다.',
    `레포: ${process.env.REPO} · PR #${process.env.PR}`,
    `범위(${process.env.KIND}, ${process.env.RANGE}): ${DIR}/review.diff`,
    `이미 달린 줄 댓글: ${DIR}/existing.jsonl (같은 줄 · 같은 내용이면 다시 달지 않는다)`,
    '지적은 댓글로 달지 않고 정해진 출력 형식의 칸으로만 낸다. 칸마다 설명을 지킨다.',
    ...prdPrompt(prepared),
  ].join('\n');

  let result = null;
  for await (const message of query({
    prompt,
    options: {
      model: process.env.REVIEW_MODEL ?? 'sonnet',
      maxTurns: Number(process.env.REVIEW_MAX_TURNS ?? 25),
      // 읽기 도구만 — 셸 · 쓰기 · 웹은 주지 않는다
      tools: ['Read', 'Grep', 'Glob'],
      allowedTools: ['Read', 'Grep', 'Glob'],
      permissionMode: 'dontAsk',
      // 레포 설정(훅 · CLAUDE.md)을 읽지 않는다 — 지시문이 AGENTS.md 를 직접 읽게 한다
      settingSources: [],
      outputFormat: { type: 'json_schema', schema: withPrd(prepared) },
    },
  })) {
    if (message.type === 'result') result = message;
  }

  const output = result?.structured_output ?? {};
  const failed = !result || result.is_error || result.subtype !== 'success';
  writeFileSync(
    `${DIR}/result.json`,
    JSON.stringify(
      {
        ok: !failed,
        error: failed
          ? redact(
              String(
                result?.result ?? result?.errors?.join(' · ') ?? '결과 없음',
              ),
            )
          : null,
        scope: output.scope ?? '',
        checked: output.checked ?? '',
        prd: output.prd ?? null,
        findings: Array.isArray(output.findings) ? output.findings : [],
        cost: result?.total_cost_usd ?? 0,
        turns: result?.num_turns ?? 0,
        usage: result?.usage ?? {},
      },
      null,
      2,
    ),
  );
  console.log(
    `리뷰 ${failed ? '실패' : '끝'} · 지적 ${output.findings?.length ?? 0} · $${(result?.total_cost_usd ?? 0).toFixed(4)} · 턴 ${result?.num_turns ?? 0}`,
  );
}

/** 다른 점의 줄 번호를 실제 줄로 — 줄 댓글과 같이 모델이 diff 파일의 줄 번호를 낼 때가 있다. 못 찾으면 파일만 가리킨다 */
function placeDiffs(prd, dir) {
  const file = `${dir}/review.diff`;
  if (!prd?.diffs?.length || !existsSync(file)) return prd ?? {};
  const diffText = readFileSync(file, 'utf8');
  return {
    ...prd,
    diffs: prd.diffs.map((diff) => {
      const length = diff.path ? fileLength(diff.path) : null;
      const line =
        length !== null && diff.line > length
          ? (fromDiffLine(diffText, diff.path, diff.line) ?? 0)
          : diff.line;
      return { ...diff, line };
    }),
  };
}

/**
 * 다른 점의 줄 댓글(comments)과 요약에 붙일 절(section)을 만들고, 다음 리뷰가 이어받을 목록을 파일로 남긴다(워크플로가 댓글에 숨겨 붙인다).
 * lines 는 줄 댓글을 달 수 있는 줄(commentableLines), existing 은 이미 달린 줄 댓글이다.
 */
export function prdReview(
  result,
  { dir = DIR, lines = new Map(), existing = [] } = {},
) {
  try {
    return buildPrdReview(result, dir, lines, existing);
  } catch (error) {
    // PRD 쪽이 실패해도 리뷰 요약은 나가야 한다. 목록 파일을 쓰지 않아 옛 목록은 댓글에 남는다
    console.log(`PRD 절을 만들지 못함 — ${error.message}`);
    return {
      comments: [],
      count: 0,
      section: '**PRD 와 다른 점**: 대조 안 함 — 결과를 정리하지 못함',
    };
  }
}

function buildPrdReview(result, dir, lines, existing) {
  const prepared = readPrepared(dir);
  const source = `${dir}/prd-source.md`;
  const rows =
    !prepared.skipped && existsSync(source)
      ? parsePrd(readFileSync(source, 'utf8'))
      : [];
  const { diffs, dropped } = mergeDiffs(
    placeDiffs(result.prd, dir),
    prepared,
    rows,
  );
  // 가린 뒤에 숨긴다 — base64 로 바꾸면 키 모양을 알아볼 수 없다
  const safe = JSON.parse(redact(JSON.stringify(diffs)));
  if (!prepared.previousUnknown)
    writeFileSync(`${dir}/prd-marker.txt`, toMarker(safe));
  const context = { prd: result.prd, prepared, diffs: safe, dropped, rows };
  const { comments, unplaced } = prdComments(context, lines, existing);
  return {
    comments,
    count: safe.length,
    section: formatPrd({ ...context, unplaced }),
  };
}

async function post() {
  const { REPO, PR, AFTER, GH_TOKEN } = process.env;
  const result = JSON.parse(readFileSync(`${DIR}/result.json`, 'utf8'));
  const diffText = readFileSync(`${DIR}/review.diff`, 'utf8');
  const lines = commentableLines(diffText);
  const existing = readFileSync(`${DIR}/existing.jsonl`, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((row) => JSON.parse(row));

  const comments = [];
  const outside = new Set();
  for (const finding of result.findings) {
    const head = findingHead(finding);
    const line = placeLine(finding, diffText, lines, fileLength(finding.path));
    // 중복은 실제로 달 줄로 본다 — 바꾸기 전 번호로 보면 다시 돌릴 때마다 같은 댓글이 또 달린다
    const duplicate = existing.some(
      (c) =>
        c.path === finding.path &&
        c.line === (line ?? finding.line) &&
        c.body?.startsWith(head),
    );
    if (duplicate) continue;
    if (line) {
      comments.push({
        path: finding.path,
        line,
        side: 'RIGHT',
        body: redact(formatFinding(finding)),
      });
    } else {
      // diff 밖 줄에는 GitHub 가 댓글을 받지 않는다(리뷰 전체가 거절됨) — 요약으로 옮긴다
      outside.add(`${finding.path}:${finding.line}`);
    }
  }

  const prd = prdReview(result, { lines, existing });
  comments.push(...prd.comments);

  if (comments.length > 0) {
    const response = await fetch(
      `https://api.github.com/repos/${REPO}/pulls/${PR}/reviews`,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${GH_TOKEN}`,
          accept: 'application/vnd.github+json',
        },
        body: JSON.stringify({
          commit_id: AFTER,
          event: 'COMMENT',
          body: `Claude 리뷰 — 줄 댓글 ${comments.length}개`,
          comments,
        }),
      },
    );
    if (!response.ok)
      throw new Error(
        `리뷰 게시 실패 ${response.status}: ${await response.text()}`,
      );
  }
  writeFileSync(
    `${DIR}/summary.md`,
    redact(`${formatSummary(result, outside, prd.count)}\n\n${prd.section}`),
  );
  console.log(
    `줄 댓글 ${comments.length}(PRD ${prd.comments.length}) · 줄 밖 ${outside.size}`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const mode = process.argv[2];
  await (mode === 'review'
    ? review()
    : mode === 'post'
      ? post()
      : Promise.reject(new Error('review 또는 post')));
}

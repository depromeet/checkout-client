// 장부 번호 검사 — 문서 · 룰 · 코드 주석이 인용한 장부 번호가 장부에 살아 있는지 본다.
// 웹 장부(docs/code-standards.md)는 `C-xx`, 앱 장부(docs/code-standards-mobile.md)는 `M-xx` 다.
// 번호를 지우거나 합친 PR 이 인용하는 곳을 빠뜨리면, 에이전트가 없는 번호 · 결번을 찾아 헤매거나 옛 기준을 따른다.
//
//   node scripts/check-standards-index.mjs   어긋난 인용을 적고 실패한다
//
// 살아 있는 번호 = 장부의 `### C-xx`(앱은 `### M-xx`) 제목. 결번 = 장부 "결번" 표의 첫 칸. 결번은 그 표 안에서만 쓸 수 있고,
// 새 기준 제목에 다시 붙이지 않는다(번호는 다시 쓰지 않는다).
// 룰은 장부 제목을 풀어 써서 제목은 맞춰 보지 않는다 — 번호만 본다.
// 시험(pnpm test:hooks, CI)이 레포 전체를 돌려 막는다.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.join(import.meta.dirname, '..');
/** 장부마다 번호 앞말 — 인용은 앞말로 어느 장부인지 가린다 */
const LEDGERS = [
  { file: 'docs/code-standards.md', prefix: 'C' },
  { file: 'docs/code-standards-mobile.md', prefix: 'M' },
];

/** 인용을 찾는 곳 — 장부를 읽는 사람 · 에이전트가 보는 문서와 코드 */
const SCAN = [
  'AGENTS.md',
  'README.md',
  '.claude/rules',
  '.agents/skills',
  '.github',
  'docs',
  'apps/web/src',
  'apps/web/e2e',
  'apps/mobile',
  'packages',
  'scripts',
];
const SKIP_DIRS = new Set([
  'node_modules',
  '.next',
  '.turbo',
  '.expo',
  'storybook-static',
]);
/** 생성물 폴더 — 이름만으로 빼면 로컬 모듈의 `modules/<이름>/android` 소스까지 빠져서 경로로 뺀다 */
const SKIP_PATHS = new Set(['apps/mobile/ios', 'apps/mobile/android']);
const EXTS = new Set([
  '.md',
  '.ts',
  '.tsx',
  '.mjs',
  '.js',
  '.yml',
  '.kt',
  '.swift',
]);
/** SVG 경로 값(`d="M-12 3h4"`)은 번호처럼 보여도 인용이 아니다 */
const SVG_PATH = /\bd="[^"]*"/g;
// 이 검사와 그 시험은 일부러 틀린 번호를 예로 든다
const SELF = new Set([
  'scripts/check-standards-index.mjs',
  'scripts/check-standards-index.test.mjs',
]);

/** 장부에서 살아 있는 번호와 결번을 읽는다 */
export function readLedger(text, prefix = 'C') {
  const live = new Set(
    [...text.matchAll(new RegExp(`^### ${prefix}-(\\d{2}) `, 'gm'))].map(
      (m) => m[1],
    ),
  );
  const retiredStart = text.indexOf('\n## 결번');
  const retiredTable = retiredStart === -1 ? '' : text.slice(retiredStart);
  const retired = new Set(
    [
      ...retiredTable.matchAll(new RegExp(`^\\| ${prefix}-(\\d{2}) `, 'gm')),
    ].map((m) => m[1]),
  );
  return { prefix, live, retired, retiredStart };
}

/** 글 한 편에서 살아 있지 않은 번호 인용을 찾는다 — [줄, 번호, 결번인가] */
export function badCitations(text, { prefix = 'C', live, retired }) {
  const cite = new RegExp(`\\b${prefix}-(\\d{2})\\b`, 'g');
  const found = [];
  text.split('\n').forEach((line, index) => {
    for (const match of line.replace(SVG_PATH, '').matchAll(cite)) {
      if (live.has(match[1])) continue;
      found.push({
        line: index + 1,
        number: `${prefix}-${match[1]}`,
        retired: retired.has(match[1]),
      });
    }
  });
  return found;
}

/** 결번 표에 있는 번호를 다시 붙인 장부 제목 — [줄, 번호]. 옛 인용이 엉뚱한 새 기준을 가리키게 된다 */
export function reusedNumbers(text, { prefix = 'C', retired }) {
  const heading = new RegExp(`^### ${prefix}-(\\d{2}) `);
  const found = [];
  text.split('\n').forEach((line, index) => {
    const match = line.match(heading);
    if (match !== null && retired.has(match[1]))
      found.push({ line: index + 1, number: `${prefix}-${match[1]}` });
  });
  return found;
}

/** 폴더면 아래의 글 파일을 모두, 파일이면 그 파일 하나 (없으면 빈 목록) */
function files(entry) {
  const abs = path.join(ROOT, entry);
  if (!existsSync(abs)) return [];
  if (!statSync(abs).isDirectory()) return [entry];
  return readdirSync(abs, { withFileTypes: true }).flatMap((dirent) => {
    if (dirent.isDirectory()) {
      const dir = path.posix.join(entry, dirent.name);
      return SKIP_DIRS.has(dirent.name) || SKIP_PATHS.has(dir)
        ? []
        : files(dir);
    }
    return EXTS.has(path.extname(dirent.name))
      ? [path.posix.join(entry, dirent.name)]
      : [];
  });
}

/** 레포 전체를 본다 — 어긋난 인용 목록 */
export function check() {
  const problems = [];
  const sources = SCAN.flatMap(files).filter((f) => !SELF.has(f));
  for (const { file: ledgerFile, prefix } of LEDGERS) {
    const ledgerText = readFileSync(path.join(ROOT, ledgerFile), 'utf8');
    const ledger = readLedger(ledgerText, prefix);
    for (const reused of reusedNumbers(ledgerText, ledger))
      problems.push({ file: ledgerFile, ...reused, reused: true });
    for (const file of sources) {
      let text = readFileSync(path.join(ROOT, file), 'utf8');
      // 장부 자신은 결번 표 앞까지만 본다 — 결번 표는 지운 번호를 적는 곳이다
      if (file === ledgerFile && ledger.retiredStart !== -1)
        text = text.slice(0, ledger.retiredStart);
      for (const bad of badCitations(text, ledger))
        problems.push({ file, ...bad });
    }
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = check();
  const reason = ({ reused, retired }) => {
    if (reused) return '결번을 새 기준에 다시 붙였다. 다음 번호를 쓴다';
    if (retired) return '결번이다. 장부 "결번" 표의 지금 자리로 바꾼다';
    return '장부에 없는 번호다';
  };
  for (const problem of problems) {
    console.error(
      `${problem.file}:${problem.line} ${problem.number} — ${reason(problem)}`,
    );
  }
  if (problems.length > 0) process.exit(1);
  console.log('장부 번호 인용: 모두 장부에 있다');
}

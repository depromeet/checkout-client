// 없는 토큰 클래스 찾기 — 웹 소스에서 디자인 토큰에 없는 Tailwind 클래스를 찾는다 (C-56).
// Tailwind 는 모르는 클래스를 오류 없이 건너뛴다. 린트 · 타입 검사 · 빌드가 모두 통과하고 그 스타일만 빠진다
// (#15 에서 `min-h-dimension-48` 이 토큰 유틸리티가 없던 때 아무 일도 하지 않아 높이가 빠졌다).
//
//   node scripts/check-token-classes.mjs   걸린 클래스를 파일:줄로 적고 실패한다 (pnpm check:tokens)
//
// 토큰 이름은 웹 CSS(`tokens.css` · `globals.css`)에서 읽는다 — 토큰이 바뀌면 이 파일은 고치지 않는다.
// 보는 것: 토큰 이름공간이 분명해 오탐이 없는 셋만.
//   - `typo-*` — `@utility typo-…` 로 정의된 이름만
//   - 토큰 유틸리티(`size-dimension-*` · `border-width-*` 등 `@utility <이름>-*`) — 값이 그 이름공간 토큰에 있어야 한다.
//     `<무엇>-dimension-*` 인데 그런 유틸리티가 없으면(`max-w-dimension-24`) 그것도 걸린다
//   - 색 — 색 유틸리티(`bg-` · `text-` · `border-` …) 뒤가 토큰 색 묶음(`gray` · `foreground` …)으로 시작하면 `--color-*` 에 있어야 한다
// 보지 않는 것: 간격 · 반경 · 그림자 숫자(`p-13` · `rounded-lg`) — Tailwind 기본 유틸리티 값과 이름이 겹쳐
// 토큰 파일만으로 가릴 수 없다. 주석 안의 글은 보지 않는다. 토큰 생성기(`src/styles/tokens/`)는 토큰 이름을 데이터로 다뤄 뺀다.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.join(import.meta.dirname, '..');
const WEB = path.join(ROOT, 'apps/web');
export const CSS_FILES = [
  path.join(WEB, 'src/styles/tokens/tokens.css'),
  path.join(WEB, 'src/app/globals.css'),
];
export const SOURCE_DIR = path.join(WEB, 'src');
/** 토큰 이름을 데이터로 다루는 생성기 · 그 시험 — 소스 클래스가 아니다 */
const SKIP_DIRS = ['styles/tokens'];
/** tailwind-merge 설정 — 클래스가 아니라 그룹 이름(`'border-width-token'`)을 문자열로 쓴다 */
const SKIP_FILES = ['lib/cn.ts'];

/** 색 토큰을 받는 Tailwind 유틸리티 — 긴 것이 먼저 와야 `ring-offset-white` 가 `ring-` 으로 잘리지 않는다 */
const COLOR_UTILITIES = [
  'ring-offset',
  'inset-shadow',
  'inset-ring',
  'drop-shadow',
  'placeholder',
  'decoration',
  'border-x',
  'border-y',
  'border-t',
  'border-r',
  'border-b',
  'border-l',
  'border-s',
  'border-e',
  'outline',
  'divide',
  'accent',
  'shadow',
  'border',
  'stroke',
  'caret',
  'ring',
  'fill',
  'from',
  'text',
  'via',
  'bg',
  'to',
];

/** 앞이 글자 · 숫자 · `-` 가 아닐 때만 클래스의 시작으로 본다 (`context-gray` 의 `text-` 를 잡지 않게) */
const START = String.raw`(?<![\w-])`;

/**
 * CSS 에서 토큰 이름을 모은다.
 * - exact: `@utility typo-body-1-normal-bold { … }` 처럼 값 없는 유틸리티 이름
 * - functional: `@utility size-dimension-* { …--value(--dimension-*)… }` → 접두어 → 이름공간
 * - keys: 이름공간 → 토큰 이름(`--dimension-24` → `24`). 색은 `color`
 */
export function readTokens(cssTexts) {
  const css = cssTexts.join('\n');
  const exact = new Set();
  const functional = new Map();
  for (const m of css.matchAll(
    /@utility\s+([a-z0-9-]+?)(-\*)?\s*\{([^}]*)\}/g,
  )) {
    const [, name, star, body] = m;
    if (star === undefined) {
      exact.add(name);
      continue;
    }
    const value = /--value\(--([a-z0-9-]+)-\*\)/.exec(body);
    if (value !== null) functional.set(name, value[1]);
  }
  const keys = new Map();
  for (const ns of new Set(['color', ...functional.values()])) {
    const found = new Set();
    for (const m of css.matchAll(
      new RegExp(String.raw`^\s*--${ns}-([a-z0-9_-]+)\s*:`, 'gm'),
    ))
      found.add(m[1]);
    keys.set(ns, found);
  }
  return { exact, functional, keys };
}

/**
 * 주석을 같은 길이의 빈칸으로 바꾼다 — 줄 번호가 그대로 남는다. `https://` 처럼 앞이 빈칸이 아닌 `//` 는 주석으로 보지 않는다.
 * 두 주석을 한 번에 훑어 먼저 나온 것부터 지운다 — 한 줄 주석 안의 경로 글롭(별표 앞 슬래시)을 여러 줄 주석 시작으로 읽지 않는다.
 */
export function blankComments(source) {
  const blank = (s) => s.replace(/[^\n]/g, ' ');
  return source.replace(
    /\/\*[\s\S]*?\*\/|(^|\s)(\/\/[^\n]*)/gm,
    (match, before, lineComment) =>
      lineComment === undefined ? blank(match) : before + blank(lineComment),
  );
}

/** 클래스 값의 `.` 은 토큰 이름에서 `_` 다 (`size-dimension-0.5` → `--dimension-0_5`) */
const tokenKey = (value) => value.replaceAll('.', '_');

/** 소스 한 파일에서 토큰에 없는 클래스를 찾는다 → [{ index, className, reason }] */
export function findUnknownClasses(source, tokens) {
  const text = blankComments(source);
  const found = [];
  const colorKeys = tokens.keys.get('color') ?? new Set();
  const colorGroups = new Set([...colorKeys].map((key) => key.split('-')[0]));
  const dimensionUtilities = [...tokens.functional]
    .filter(([, ns]) => ns === 'dimension')
    .map(([name]) => name);

  for (const m of text.matchAll(
    new RegExp(`${START}typo-[a-z0-9-]*[a-z0-9]`, 'g'),
  )) {
    if (!tokens.exact.has(m[0]))
      found.push({
        index: m.index,
        className: m[0],
        reason: '글자 토큰(`@utility typo-…`)에 없다',
      });
  }

  for (const m of text.matchAll(
    new RegExp(`${START}((?:[a-z]+-)*?[a-z]+)-dimension-([a-z0-9_.]+)`, 'g'),
  )) {
    const utility = `${m[1]}-dimension`;
    const ns = tokens.functional.get(utility);
    if (ns === undefined)
      found.push({
        index: m.index,
        className: m[0],
        reason: `\`${utility}-*\` 유틸리티가 없다 (있는 것: ${dimensionUtilities.join(' · ')})`,
      });
    else if (!(tokens.keys.get(ns) ?? new Set()).has(tokenKey(m[2])))
      found.push({
        index: m.index,
        className: m[0],
        reason: `\`--${ns}-*\` 토큰에 \`${m[2]}\` 이 없다`,
      });
  }

  for (const [utility, ns] of tokens.functional) {
    if (ns === 'dimension') continue;
    for (const m of text.matchAll(
      new RegExp(`${START}${utility}-([a-z0-9_.-]*[a-z0-9_])`, 'g'),
    )) {
      if (!(tokens.keys.get(ns) ?? new Set()).has(tokenKey(m[1])))
        found.push({
          index: m.index,
          className: m[0],
          reason: `\`--${ns}-*\` 토큰에 \`${m[1]}\` 이 없다`,
        });
    }
  }

  for (const m of text.matchAll(
    new RegExp(
      `${START}(?:${COLOR_UTILITIES.join('|')})-([a-z][a-z0-9_.-]*[a-z0-9])(?:/[0-9]+)?(?![\\w-])`,
      'g',
    ),
  )) {
    const value = m[1];
    if (!colorGroups.has(value.split('-')[0])) continue;
    if (!colorKeys.has(tokenKey(value)))
      found.push({
        index: m.index,
        className: m[0],
        reason: `색 토큰(\`--color-*\`)에 \`${value}\` 이 없다`,
      });
  }

  return found.sort((a, b) => a.index - b.index);
}

/** 검사할 웹 소스 파일 (`.ts` · `.tsx`, 생성기 폴더 제외) */
export function sourceFiles(dir = SOURCE_DIR) {
  return readdirSync(dir, { recursive: true })
    .map((f) => String(f).split(path.sep).join('/'))
    .filter((f) => /\.tsx?$/.test(f))
    .filter((f) => !SKIP_DIRS.some((skip) => f.startsWith(`${skip}/`)))
    .filter((f) => !SKIP_FILES.includes(f))
    .sort();
}

/** 웹 소스 전체를 검사해 걸린 줄을 돌려준다 → ['apps/web/src/…:12  클래스 — 이유'] */
export function check() {
  const tokens = readTokens(CSS_FILES.map((f) => readFileSync(f, 'utf8')));
  const out = [];
  for (const file of sourceFiles()) {
    const source = readFileSync(path.join(SOURCE_DIR, file), 'utf8');
    for (const hit of findUnknownClasses(source, tokens)) {
      const line = source.slice(0, hit.index).split('\n').length;
      out.push(
        `apps/web/src/${file}:${line}  ${hit.className} — ${hit.reason}`,
      );
    }
  }
  return out;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const hits = check();
  if (hits.length > 0) {
    console.error(
      `⛔ 토큰에 없는 Tailwind 클래스 ${hits.length}개 — CSS 가 생기지 않는다 (C-56). 이름은 apps/web/src/styles/tokens/tokens.css 에서 찾는다.\n${hits.join('\n')}`,
    );
    process.exit(1);
  }
  console.log('토큰에 없는 Tailwind 클래스 없음');
}

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildAppTokensTs } from './app-tokens.ts';
import {
  type FigmaTokens,
  type FigmaVariable,
  figmaTokensSchema,
} from './figma-tokens.schema.ts';
import {
  COMPONENT_COLLECTION,
  cssName,
  glassDeclarations,
  groupOf,
  isStrokeWidth,
  isUnfilledOnBrand,
  numberUnit,
  ON_BRAND_MODE,
  SEMANTIC_COLLECTION,
  semanticThemeName,
  shadowLayers,
  shadowToken,
  typoClassName,
  typoValues,
} from './token-names.ts';

/**
 * Figma 에서 내보낸 토큰 JSON(`figma-tokens.json`)을 Tailwind 4 CSS(`tokens.css`)로 바꾼다.
 * 같은 명령이 앱(React Native)용 토큰(`packages/shared/src/design-tokens.ts`, `app-tokens.ts`)도 만든다.
 * 시안이 바뀌면 JSON 을 다시 받아 `pnpm --filter @checkout/web tokens` 로 다시 만든다.
 */

/** Tailwind 테마(클래스가 생기는 이름공간)로 넣는 컬렉션 — 나머지는 `:root` 변수로만 둔다 */
const THEME_COLLECTIONS = ['Color'];
/** Scale 컬렉션에서 Tailwind 테마로 넣는 묶음 — `p-16` · `rounded-12` · `size-dimension-18` */
const THEME_SCALE_GROUPS = ['spacing', 'radius', 'dimension'];
/**
 * 시안이 정하는 종류의 Tailwind 기본값은 끈다 — 시안에 없는 값(`bg-red-500` · `p-13` · `text-2xl` · `shadow-md`)은 클래스가 생기지 않는다.
 * 글자 크기 · 굵기 · 자간 · 행간은 `typo-*` 한 클래스로만 쓴다.
 */
const DISABLED_DEFAULTS = [
  'color',
  'spacing',
  'radius',
  'text',
  'font-weight',
  'tracking',
  'leading',
  'shadow',
  'drop-shadow',
];
const LIGHT_MODE = 'Light';
const DARK_MODE = 'Dark';

/**
 * dimension(아이콘 · 컨트롤 크기, Figma 쓰임 범위 너비·높이)은 간격(`p-*` · `gap-*`)과 섞이지 않게 크기 클래스만 만든다.
 * Tailwind 의 `w-*` · `h-*` · `size-*` 는 간격 값을 쓰므로 이름을 따로 둔다.
 * `min-h-dimension-*` 은 내용에 따라 늘어나되 시안 최소 높이를 지켜야 하는 줄(시안 `List Cell` 56)에 쓴다.
 */
const DIMENSION_UTILITIES = [
  '@utility size-dimension-* {',
  '  width: --value(--dimension-*);',
  '  height: --value(--dimension-*);',
  '}',
  '',
  '@utility w-dimension-* {',
  '  width: --value(--dimension-*);',
  '}',
  '',
  '@utility h-dimension-* {',
  '  height: --value(--dimension-*);',
  '}',
  '',
  '@utility min-h-dimension-* {',
  '  min-height: --value(--dimension-*);',
  '}',
  '',
  '@utility border-width-* {',
  '  border-width: --value(--border-width-*);',
  '}',
];

export function buildTokensCss(tokens: FigmaTokens) {
  /** `컬렉션:이름` → 그 변수의 CSS 변수 이름 — 다른 변수를 가리키는 값을 `var()` 로 바꿀 때 쓴다 */
  const cssNameByQualifiedName = new Map<string, string>();
  for (const collection of tokens.collections) {
    for (const variable of collection.variables) {
      cssNameByQualifiedName.set(
        `${collection.name}:${variable.name}`,
        cssName(variable, collection.name),
      );
    }
  }

  function cssValue(variable: FigmaVariable, mode: string) {
    const value = variable.values[mode];
    if (value === undefined) {
      throw new Error(`${variable.name} 에 ${mode} 모드 값이 없다`);
    }
    if (typeof value === 'object') {
      const target = cssNameByQualifiedName.get(value.alias);
      if (target === undefined)
        throw new Error(
          `${variable.name} 이 가리키는 ${value.alias} 를 찾지 못했다`,
        );
      return `var(${target})`;
    }
    if (typeof value === 'number')
      return `${value}${numberUnit(variable.name)}`;
    return value;
  }

  const theme: string[] = [];
  const themeInline: string[] = [];
  const root: string[] = [];
  const dark: string[] = [];
  const onBrand: string[] = [];

  for (const collection of tokens.collections) {
    const mode = collection.defaultMode;

    if (collection.name === SEMANTIC_COLLECTION) {
      for (const variable of collection.variables) {
        const name = cssName(variable, collection.name);
        root.push(`  ${name}: ${cssValue(variable, LIGHT_MODE)};`);
        // 1팀 파일은 Figma 무료 플랜이라 모드가 하나다 — Dark 가 없으면 Dark 값을 만들지 않는다
        if (collection.modes.includes(DARK_MODE)) {
          dark.push(`  ${name}: ${cssValue(variable, DARK_MODE)};`);
        }
        themeInline.push(`  ${semanticThemeName(variable)}: var(${name});`);
      }
      continue;
    }

    if (collection.name === COMPONENT_COLLECTION) {
      for (const variable of collection.variables) {
        const name = cssName(variable, collection.name);
        const value = cssValue(variable, mode);
        theme.push(`  ${name}: ${value};`);
        if (isUnfilledOnBrand(variable)) continue;
        const onBrandValue = cssValue(variable, ON_BRAND_MODE);
        if (onBrandValue !== value) onBrand.push(`  ${name}: ${onBrandValue};`);
      }
      continue;
    }

    for (const variable of collection.variables) {
      const declaration = `  ${cssName(variable, collection.name)}: ${cssValue(variable, mode)};`;
      const inTheme =
        THEME_COLLECTIONS.includes(collection.name) ||
        THEME_SCALE_GROUPS.includes(groupOf(variable.name)) ||
        isStrokeWidth(variable);
      (inTheme ? theme : root).push(declaration);
    }
  }

  const shadows = tokens.effectStyles.flatMap((style) => {
    const token = shadowToken(style);
    if (!token) return [];
    const layers = shadowLayers(style, token.namespace === 'shadow');
    return [`  --${token.namespace}-${token.name}: ${layers.join(', ')};`];
  });
  const glass = tokens.effectStyles.flatMap(glassDeclarations);

  const typoUtilities = tokens.textStyles.map((style) => {
    const values = typoValues(style);
    return [
      `@utility ${typoClassName(style)} {`,
      `  font-size: ${values.fontSize};`,
      `  line-height: ${values.lineHeight};`,
      `  letter-spacing: ${values.letterSpacing};`,
      `  font-weight: ${values.fontWeight};`,
      `}`,
    ].join('\n');
  });

  return [
    `/* 자동 생성 파일 — 손으로 고치지 않는다. figma-tokens.json 을 바꾼 뒤 \`pnpm --filter @checkout/web tokens\` */`,
    `/* 원본: ${tokens.source.file} (${tokens.source.exportedAt}) */`,
    '',
    '/* 시안에 있는 값만 클래스로 만든다 — 시안이 정하는 종류의 Tailwind 기본값은 끈다 */',
    '@theme {',
    ...DISABLED_DEFAULTS.map((namespace) => `  --${namespace}-*: initial;`),
    '}',
    '',
    '/* static — 클래스로 쓰지 않은 토큰도 변수로 늘 내보낸다(var() 로 읽는 곳) */',
    '@theme static {',
    ...theme,
    ...shadows,
    ...glass,
    '}',
    '',
    '@theme inline {',
    ...themeInline,
    '}',
    '',
    ':root {',
    ...root,
    '}',
    '',
    // Dark · On Brand 는 값이 있을 때만 — 1팀 파일은 모드 하나 · Component 컬렉션 없음
    ...block(
      '/* Dark 모드 값 — 켜는 방식(시스템 설정 · 앱이 알려 주기)은 아직 정하지 않았다. 이 속성을 건 요소 안에서만 Dark 값이 된다 */',
      "[data-theme='dark']",
      dark,
    ),
    ...block(
      '/* On Brand 값 — 브랜드색 바탕 요소에 이 속성을 걸면 안의 컴포넌트 토큰이 바탕 위 값이 된다 */',
      "[data-tone='on-brand']",
      onBrand,
    ),
    ...DIMENSION_UTILITIES,
    '',
    ...typoUtilities.flatMap((utility) => [utility, '']),
  ].join('\n');
}

/** 선언이 있을 때만 선택자 블록을 만든다 */
function block(comment: string, selector: string, declarations: string[]) {
  if (declarations.length === 0) return [];
  return [comment, `${selector} {`, ...declarations, '}', ''];
}

// jsdom 시험 환경의 URL 은 node:fs 가 받지 않아 문자열 경로로 둔다
const HERE = dirname(fileURLToPath(import.meta.url));
const JSON_PATH = join(HERE, 'figma-tokens.json');
const CSS_PATH = join(HERE, 'tokens.css');
/** 앱이 `@checkout/shared` 로 가져가는 토큰 — 웹 폴더 밖이지만 같은 JSON 에서 함께 만든다 */
const APP_TOKENS_PATH = join(
  HERE,
  '../../../../../packages/shared/src/design-tokens.ts',
);

export function readFigmaTokens() {
  return figmaTokensSchema.parse(JSON.parse(readFileSync(JSON_PATH, 'utf8')));
}

export function readTokensCss() {
  return readFileSync(CSS_PATH, 'utf8');
}

export function readAppTokensTs() {
  return readFileSync(APP_TOKENS_PATH, 'utf8');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tokens = readFigmaTokens();
  writeFileSync(CSS_PATH, buildTokensCss(tokens));
  process.stderr.write(`만듦 ${CSS_PATH}\n`);
  writeFileSync(APP_TOKENS_PATH, buildAppTokensTs(tokens));
  process.stderr.write(`만듦 ${APP_TOKENS_PATH}\n`);
}

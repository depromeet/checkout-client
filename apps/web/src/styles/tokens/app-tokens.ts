import type { FigmaTokens, FigmaVariable } from './figma-tokens.schema.ts';
import {
  COLOR_COLLECTION,
  cssName,
  fontWeightOf,
  groupOf,
  isStrokeWidth,
  letterSpacingEm,
  SEMANTIC_COLLECTION,
  semanticThemeName,
  shadowLayers,
  shadowToken,
  typoClassName,
} from './token-names.ts';

/**
 * Figma 토큰 → 앱(React Native)이 쓰는 TS 객체(`packages/shared/src/design-tokens.ts`).
 * 웹 `tokens.css` 와 같은 JSON 에서 같은 이름 규칙으로 만든다 — 키는 웹 클래스에서 앞말을 뗀 것이다
 * (`bg-gray-900` → `colors['gray-900']` · `p-16` → `spacing['16']` · `typo-heading-2-bold` → `typography['heading-2-bold']`).
 * 넣는 것: 원색 · 의미 색(Light) · 숫자 토큰(Scale) · 글자 스타일 · 그림자. 유리 효과(Glass)는 배경 흐림이 RN 스타일에 없어 넣지 않는다.
 */

/** 숫자 토큰을 담는 컬렉션 — 묶음(이름의 첫 마디)마다 객체 하나 */
const SCALE_COLLECTION = 'Scale';
/** 의미 색은 모드 하나(Light)만 있다 — 앱은 Dark 를 켜는 방식이 정해지면 따로 만든다 */
const SEMANTIC_MODE = 'Light';
/** 테두리 두께(쓰임 범위 STROKE_FLOAT)를 모으는 객체 이름 — 웹 `border-width-*` 클래스와 같은 키 */
const BORDER_WIDTH_GROUP = 'border-width';
/** opacity 토큰은 % 로 온다(52) — RN `opacity` 는 0~1 이다 */
const PERCENT_GROUPS = ['opacity'];
/** RN 자간은 pt 다 — 웹 em 에 글자 크기를 곱한 뒤 이 자릿수로 자른다 */
const LETTER_SPACING_PT_DIGITS = 2;

const COLOR_PREFIX = '--color-';

/** 앱 토큰 객체 — `buildAppTokensTs` 가 이것을 TS 글로 옮긴다. 묶음 순서는 JSON 순서를 따른다 */
export function appTokens(tokens: FigmaTokens) {
  /** `컬렉션:이름` → 변수와 그 컬렉션의 기본 모드 — 별칭은 가리킨 컬렉션의 모드로 읽는다(의미 색 Light → 원색 Value) */
  const variables = new Map<
    string,
    { variable: FigmaVariable; mode: string }
  >();
  for (const collection of tokens.collections) {
    for (const variable of collection.variables) {
      variables.set(`${collection.name}:${variable.name}`, {
        variable,
        mode: collection.defaultMode,
      });
    }
  }

  /** 다른 변수를 가리키는 값은 끝까지 따라가 실제 값으로 — RN 에는 `var()` 가 없다 */
  function resolve(
    variable: FigmaVariable,
    mode: string,
    seen: string[] = [],
  ): string | number {
    const value = variable.values[mode];
    if (value === undefined) {
      throw new Error(`${variable.name} 에 ${mode} 모드 값이 없다`);
    }
    if (typeof value !== 'object') return value;
    const target = variables.get(value.alias);
    if (target === undefined || seen.includes(value.alias)) {
      throw new Error(
        `${variable.name} 이 가리키는 ${value.alias} 를 찾지 못했다`,
      );
    }
    return resolve(target.variable, target.mode, [...seen, value.alias]);
  }

  const colors: Record<string, string> = {};
  const scales: Record<string, Record<string, number>> = {};

  for (const collection of tokens.collections) {
    if (
      collection.name === COLOR_COLLECTION ||
      collection.name === SEMANTIC_COLLECTION
    ) {
      const isSemantic = collection.name === SEMANTIC_COLLECTION;
      for (const variable of collection.variables) {
        const name = isSemantic
          ? semanticThemeName(variable)
          : cssName(variable, collection.name);
        const value = resolve(
          variable,
          isSemantic ? SEMANTIC_MODE : collection.defaultMode,
        );
        if (typeof value !== 'string') {
          throw new Error(`${variable.name} 은 색인데 값이 글자가 아니다`);
        }
        add(colors, keyAfter(name, COLOR_PREFIX), value, variable.name);
      }
      continue;
    }

    if (collection.name !== SCALE_COLLECTION) continue;

    for (const variable of collection.variables) {
      const value = resolve(variable, collection.defaultMode);
      if (typeof value !== 'number') {
        throw new Error(`${variable.name} 은 숫자 토큰인데 값이 숫자가 아니다`);
      }
      const group = isStrokeWidth(variable)
        ? BORDER_WIDTH_GROUP
        : groupOf(variable.name);
      const name = cssName(variable, collection.name);
      const scale = (scales[group] ??= {});
      add(
        scale,
        keyAfter(name, `--${group}-`),
        PERCENT_GROUPS.includes(group) ? value / 100 : value,
        variable.name,
      );
    }
  }

  const typography: Record<string, Record<string, number | string>> = {};
  for (const style of tokens.textStyles) {
    const letterSpacing = Number(
      (letterSpacingEm(style) * style.fontSize).toFixed(
        LETTER_SPACING_PT_DIGITS,
      ),
    );
    add(
      typography,
      keyAfter(typoClassName(style), 'typo-'),
      {
        fontSize: style.fontSize,
        lineHeight: style.lineHeight.value,
        // -0 을 0 으로
        letterSpacing: letterSpacing === 0 ? 0 : letterSpacing,
        // RN 은 굵기를 '600' 같은 글자로도 받는다 — 모든 RN 버전의 `TextStyle['fontWeight']` 에 맞는 모양
        fontWeight: String(fontWeightOf(style)),
      },
      style.name,
    );
  }

  const shadow: Record<string, string> = {};
  const dropShadow: Record<string, string> = {};
  for (const style of tokens.effectStyles) {
    const token = shadowToken(style);
    if (token === null) continue;
    if (token.namespace === 'shadow') {
      // RN `boxShadow` 는 웹과 같은 글자(쉼표로 이은 겹)를 받는다
      add(shadow, token.name, shadowLayers(style, true).join(', '), style.name);
      continue;
    }
    // RN `filter` 는 쉼표로 이은 겹을 못 읽는다 — 겹마다 `drop-shadow()` 로 감싼다
    const filter = shadowLayers(style, false)
      .map((layer) => `drop-shadow(${layer})`)
      .join(' ');
    add(dropShadow, token.name, filter, style.name);
  }

  return {
    colors,
    ...Object.fromEntries(
      Object.entries(scales).map(([group, scale]) => [camelCase(group), scale]),
    ),
    typography,
    shadow,
    dropShadow,
  };
}

export function buildAppTokensTs(tokens: FigmaTokens) {
  const sections = Object.entries(appTokens(tokens)).map(
    ([name, value]) => `  ${name}: ${literal(value, 2)},`,
  );

  return [
    `// 자동 생성 파일 — 손으로 고치지 않는다. apps/web/src/styles/tokens/figma-tokens.json 을 바꾼 뒤 \`pnpm --filter @checkout/web tokens\``,
    `// 원본: ${tokens.source.file} (${tokens.source.exportedAt})`,
    '',
    '/**',
    ' * 앱(React Native)이 쓰는 디자인 토큰 — 웹 `tokens.css` 와 같은 JSON 에서 만든 같은 값이다.',
    " * 키는 웹 클래스에서 앞말을 뗀 것이다(`bg-gray-900` → `colors['gray-900']` · `typo-heading-2-bold` → `typography['heading-2-bold']`).",
    ' * 숫자는 RN 단위(dp · pt), `opacity` 는 0~1, 글자는 시스템 글꼴 기준이다(글꼴 이름은 넣지 않는다).',
    " * 그림자는 `boxShadow: designTokens.shadow['normal-medium']` 처럼 쓴다.",
    ' * ⚠️ `dropShadow` 는 `filter` 에 쓰는 값인데 RN 0.88 에서 iOS 는 기본 설정으로 그리지 않고 Android 는 12 이상만 그린다 — 쓰기 전에 두 기기에서 본다.',
    ' */',
    'export const designTokens = {',
    ...sections,
    '} as const;',
    '',
  ].join('\n');
}

/** 이름이 정한 앞말로 시작하지 않으면 키가 웹 클래스와 어긋나므로 멈춘다 */
function keyAfter(name: string, prefix: string) {
  if (!name.startsWith(prefix)) {
    throw new Error(`${name} 이 ${prefix} 로 시작하지 않아 키를 만들지 못한다`);
  }
  return name.slice(prefix.length);
}

/** 같은 키가 두 번 오면 앞 값이 조용히 덮이므로 멈춘다 */
function add<T>(
  target: Record<string, T>,
  key: string,
  value: T,
  source: string,
) {
  if (key in target) {
    throw new Error(`${source} 의 키 ${key} 가 이미 있다`);
  }
  target[key] = value;
}

function camelCase(name: string) {
  return name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
}

/** 키는 늘 따옴표로(`'0_5'` · `'gray-900'`), 글자 값은 홑따옴표로 */
function literal(value: unknown, indent: number): string {
  if (typeof value === 'string') return `'${value}'`;
  if (typeof value === 'number') return String(value);
  if (typeof value !== 'object' || value === null) {
    throw new Error(`토큰 값 ${String(value)} 을 TS 로 옮기지 못한다`);
  }
  const pad = ' '.repeat(indent + 2);
  const lines = Object.entries(value).map(
    ([key, entry]) => `${pad}'${key}': ${literal(entry, indent + 2)},`,
  );
  return ['{', ...lines, `${' '.repeat(indent)}}`].join('\n');
}

import type {
  FigmaEffect,
  FigmaEffectStyle,
  FigmaTextStyle,
  FigmaVariable,
} from './figma-tokens.schema.ts';

/**
 * Figma 토큰 → CSS 이름 · 값 규칙. `tokens.css` 를 만드는 생성기가 쓴다.
 * (Node 가 이 폴더의 파일을 바로 돌리므로 상대 import 에 `.ts` 를 붙인다)
 */

/** 의미 색 컬렉션 — `:root` 에 `--semantic-*` 로 두고, `--color-*` 로 이어 `text-*` · `bg-*` 클래스를 만든다 */
export const SEMANTIC_COLLECTION = 'Status';
const SEMANTIC_PREFIX = '--semantic-';

/** Figma 글꼴 굵기 이름 → CSS 굵기. 시안의 "Bold" 스타일이 실제로는 SemiBold 인 단계가 있어 이름이 아니라 이 값을 따른다 */
const FONT_WEIGHTS: Record<string, number> = {
  Regular: 400,
  Medium: 500,
  SemiBold: 600,
  Bold: 700,
};

/** Figma 는 자간을 % 로 준다(-3.19%). em 으로 바꾼 뒤 시안 설명과 같은 자릿수(-0.0319em)로 자른다 */
const LETTER_SPACING_EM_DIGITS = 4;

/** 숫자 토큰의 단위 — 묶음(이름의 첫 마디) 또는 이름 전체로 찾고, 없으면 px */
const NUMBER_UNITS: Record<string, string> = {
  opacity: '%',
  'grid/columns-mobile': '',
};

const SHADOW_PREFIX = 'Shadow/';
/** 사각형이 아닌 모양에 쓰는 그림자 묶음 — `box-shadow` 가 아니라 `filter: drop-shadow` 로 */
const DROP_SHADOW_GROUP = 'Drop';

export function slug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\s/]+/g, '-');
}

/** 이름의 첫 마디 — `spacing/4` → `spacing` */
export function groupOf(name: string) {
  return name.split('/')[0];
}

/**
 * 웹 이름이 비어 있을 때 컬렉션별로 이름 앞에 붙이는 말.
 * 원색은 Tailwind 색 이름공간(`--color-*`)에 들어가야 `bg-primary-500` 같은 클래스가 생긴다 — 웹 이름이 있는 `gray/50` 도 `--color-gray-50` 이다
 */
const FALLBACK_PREFIXES: Record<string, string> = {
  Color: '--color-',
};

/** 디자이너가 Figma 에 적은 웹 이름(`var(--color-gray-50)`)을 쓰고, 없으면 컬렉션과 이름에서 만든다 */
export function cssName(variable: FigmaVariable, collection: string) {
  const fallback = `${FALLBACK_PREFIXES[collection] ?? '--'}${slug(variable.name)}`;
  const webName =
    variable.codeSyntax === undefined ? undefined : variable.codeSyntax.WEB;
  if (webName === undefined) return fallback;
  const match = webName.match(/^var\((--[\w-]+)\)$/);
  return match ? match[1] : fallback;
}

/** 의미 색의 Tailwind 색 이름 — `--semantic-foreground-…` → `--color-foreground-…` */
export function semanticThemeName(variable: FigmaVariable) {
  return cssName(variable, SEMANTIC_COLLECTION).replace(
    SEMANTIC_PREFIX,
    '--color-',
  );
}

export function numberUnit(name: string) {
  return NUMBER_UNITS[name] ?? NUMBER_UNITS[groupOf(name)] ?? 'px';
}

export function typoClassName(style: FigmaTextStyle) {
  return `typo-${slug(style.name)}`;
}

/** 글자 스타일 하나의 CSS 값 — 모르는 굵기면 조용히 넘어가지 않고 멈춘다 */
export function typoValues(style: FigmaTextStyle) {
  const fontWeight = FONT_WEIGHTS[style.fontStyle];
  if (fontWeight === undefined) {
    throw new Error(`${style.name} 의 굵기 ${style.fontStyle} 를 모른다`);
  }
  const em = Number(
    (style.letterSpacing.value / 100).toFixed(LETTER_SPACING_EM_DIGITS),
  );
  return {
    fontSize: `${style.fontSize}px`,
    lineHeight: `${style.lineHeight.value}px`,
    letterSpacing: `${em}em`,
    fontWeight,
  };
}

/**
 * 그림자 스타일 → Tailwind 이름공간과 이름. `Shadow/` 로 시작하지 않으면 null.
 * Drop 묶음은 `drop-shadow-drop-small` 이 되지 않게 묶음 이름을 뺀다 → `drop-shadow-small`
 */
export function shadowToken(style: FigmaEffectStyle) {
  if (!style.name.startsWith(SHADOW_PREFIX)) return null;
  const [group, ...rest] = style.name.slice(SHADOW_PREFIX.length).split('/');
  return group === DROP_SHADOW_GROUP
    ? { namespace: 'drop-shadow', name: slug(rest.join('/')) }
    : { namespace: 'shadow', name: slug([group, ...rest].join('/')) };
}

/** 그림자 스타일의 보이는 겹을 CSS 그림자 값으로 — `box-shadow` 는 퍼짐(spread)까지, `drop-shadow()` 는 퍼짐 없이 */
export function shadowLayers(style: FigmaEffectStyle, withSpread: boolean) {
  return style.effects
    .filter((effect) => effect.visible && effect.type === 'DROP_SHADOW')
    .map((effect) => shadowLayer(effect, withSpread));
}

function shadowLayer(effect: FigmaEffect, withSpread: boolean) {
  const { x, y } = effect.offset ?? { x: 0, y: 0 };
  const spread = withSpread ? ` ${effect.spread ?? 0}px` : '';
  return `${x}px ${y}px ${effect.radius}px${spread} ${effect.color ?? 'transparent'}`;
}

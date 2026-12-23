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

export const COLOR_COLLECTION = 'Color';
/** 브랜드 색 별칭 — `:root` 에 `--brand-*` 로만 둔다. 컴포넌트는 Component 토큰을 거쳐 쓴다 */
export const BRAND_COLLECTION = 'Brand';
/** 컴포넌트 토큰 — 색은 `--color-*`, 숫자는 Figma 쓰임 범위에 맞는 Tailwind 이름공간으로 */
export const COMPONENT_COLLECTION = 'Component';
/** Component 토큰의 브랜드색(오렌지) 바탕 위 값 — `data-tone='on-brand'` 를 건 요소 안에서만 쓴다 */
export const ON_BRAND_MODE = 'On Brand';

/** Component 색 토큰이 있어야 하는 묶음 — `color/action` → `--color-action` 이라야 `bg-action` 같은 클래스가 생긴다 */
const COMPONENT_COLOR_GROUP = 'color';

/** Component 숫자 토큰의 쓰임 범위 → Tailwind 이름공간. `button/radius` → `--radius-button-radius` → `rounded-button-radius` */
const COMPONENT_SCOPE_NAMESPACES: Record<string, string> = {
  CORNER_RADIUS: 'radius',
  WIDTH_HEIGHT: 'dimension',
  GAP: 'spacing',
  STROKE_FLOAT: 'border-width',
  // 쓰임 범위를 정하지 않은 숫자(`bottom-nav/item-size`)는 크기로 본다
  ALL_SCOPES: 'dimension',
};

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
 * 브랜드 색 별칭은 `:root` 의 `--brand-*` 로만 둔다. 의미 색은 `--semantic-*`(1팀 파일은 웹 이름을 변수 이름 그대로 `foreground/…` 로 적는다)
 */
const FALLBACK_PREFIXES: Record<string, string> = {
  [COLOR_COLLECTION]: '--color-',
  [BRAND_COLLECTION]: '--brand-',
  [SEMANTIC_COLLECTION]: SEMANTIC_PREFIX,
};

/** 기본 변수 중 테두리 두께(쓰임 범위 STROKE_FLOAT) — `field/border` → `--border-width-field-border` 라야 `border-width-*` 클래스가 생긴다 */
const STROKE_SCOPE = 'STROKE_FLOAT';

/** 테두리 두께 숫자인가 — Component 컬렉션이 없어진 뒤 기본 변수(Scale)에 들어온 `field/border` 같은 값 */
export function isStrokeWidth(variable: FigmaVariable) {
  return (
    variable.type === 'FLOAT' && (variable.scopes ?? []).includes(STROKE_SCOPE)
  );
}

/** On Brand 값이 0 이면 디자이너가 아직 안 채운 것으로 본다 — 숫자 토큰이 0 이 되면 컴포넌트가 사라지므로 Default 값을 그대로 쓴다 */
export function isUnfilledOnBrand(variable: FigmaVariable) {
  return variable.values[ON_BRAND_MODE] === 0;
}

/**
 * 디자이너가 Figma 에 적은 웹 이름(`var(--color-gray-50)`)을 쓰고, 없으면 컬렉션과 이름에서 만든다.
 * 웹 이름이 변수 이름으로 끝나지 않으면 복사 실수로 보고 쓰지 않는다 — `radius/6` 에 `var(--radius-4)` 가 적히면
 * `--radius-4` 가 두 번 정의돼 4 가 6 으로 조용히 덮인다(2026-12-07 시안)
 */
export function cssName(variable: FigmaVariable, collection: string) {
  const { codeSyntax } = variable;
  const webName =
    codeSyntax === undefined || codeSyntax === null
      ? undefined
      : codeSyntax.WEB;
  const match =
    webName === undefined ? null : webName.match(/^var\((--[\w-]+)\)$/);
  if (match === null || !match[1].endsWith(slug(variable.name))) {
    return fallbackName(variable, collection);
  }
  return match[1];
}

/** 웹 이름이 없을 때 — Color `primary/500` → `--color-primary-500` · Brand `primary/normal` → `--brand-primary-normal` */
function fallbackName(variable: FigmaVariable, collection: string) {
  if (collection === COMPONENT_COLLECTION) return componentName(variable);
  if (isStrokeWidth(variable)) return `--border-width-${slug(variable.name)}`;
  return `${FALLBACK_PREFIXES[collection] ?? '--'}${slug(variable.name)}`;
}

/** Component — 색은 이름 그대로(`color/action` → `--color-action`), 숫자는 쓰임 범위의 이름공간 아래 */
function componentName(variable: FigmaVariable) {
  const name = slug(variable.name);
  if (variable.type === 'COLOR') {
    // `color/` 밖의 색(`button/bg` → `--button-bg`)은 Tailwind 색 이름공간이 아니라 클래스가 조용히 안 생긴다
    // 만들어진 이름으로 본다 — `Color/Action` 도 `--color-action` 이라 클래스가 생긴다
    if (!name.startsWith(`${COMPONENT_COLOR_GROUP}-`)) {
      throw new Error(
        `${variable.name} 은 색인데 ${COMPONENT_COLOR_GROUP}/ 로 시작하지 않아 색 클래스를 만들지 못한다`,
      );
    }
    return `--${name}`;
  }
  const scope = (variable.scopes ?? []).find(
    (candidate) => COMPONENT_SCOPE_NAMESPACES[candidate] !== undefined,
  );
  if (scope === undefined) {
    throw new Error(
      `${variable.name} 의 쓰임 범위 ${(variable.scopes ?? []).join(',')} 로 이름공간을 정하지 못했다`,
    );
  }
  return `--${COMPONENT_SCOPE_NAMESPACES[scope]}-${name}`;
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

/** 글자 스타일의 굵기 숫자 — 모르는 굵기면 조용히 넘어가지 않고 멈춘다 */
export function fontWeightOf(style: FigmaTextStyle) {
  const fontWeight = FONT_WEIGHTS[style.fontStyle];
  if (fontWeight === undefined) {
    throw new Error(`${style.name} 의 굵기 ${style.fontStyle} 를 모른다`);
  }
  return fontWeight;
}

/** 글자 스타일의 자간(em) — 웹 CSS 와 앱 토큰이 같은 값에서 출발하게 한 곳에서 자른다 */
export function letterSpacingEm(style: FigmaTextStyle) {
  return Number(
    (style.letterSpacing.value / 100).toFixed(LETTER_SPACING_EM_DIGITS),
  );
}

/** 글자 스타일 하나의 CSS 값 */
export function typoValues(style: FigmaTextStyle) {
  return {
    fontSize: `${style.fontSize}px`,
    lineHeight: `${style.lineHeight.value}px`,
    letterSpacing: `${letterSpacingEm(style)}em`,
    fontWeight: fontWeightOf(style),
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

const GLASS_PREFIX = 'Glass/';

/**
 * 유리 효과 스타일 → `shadow-glass-*` · `backdrop-blur-glass-*` 선언. `Glass/` 로 시작하지 않으면 빈 배열.
 * 반투명 면 색은 효과가 아니라 쓰는 컴포넌트의 채우기다.
 * Figma 배경 흐림 값은 CSS `blur()` 의 두 배라 반으로 옮긴다(Dev Mode 가 내는 CSS 와 같게).
 */
export function glassDeclarations(style: FigmaEffectStyle) {
  if (!style.name.startsWith(GLASS_PREFIX)) return [];
  const name = `glass-${slug(style.name.slice(GLASS_PREFIX.length))}`;
  const shadows = shadowLayers(style, true);
  const blur = style.effects.find(
    (effect) => effect.visible && effect.type === 'BACKGROUND_BLUR',
  );
  return [
    ...(shadows.length > 0
      ? [`  --shadow-${name}: ${shadows.join(', ')};`]
      : []),
    ...(blur === undefined ? [] : [`  --blur-${name}: ${blur.radius / 2}px;`]),
  ];
}

function shadowLayer(effect: FigmaEffect, withSpread: boolean) {
  const { x, y } = effect.offset ?? { x: 0, y: 0 };
  const spread = withSpread ? ` ${effect.spread ?? 0}px` : '';
  return `${x}px ${y}px ${effect.radius}px${spread} ${effect.color ?? 'transparent'}`;
}

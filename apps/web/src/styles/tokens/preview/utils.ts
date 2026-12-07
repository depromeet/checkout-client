// Storybook 토큰 페이지(Tokens.stories.tsx)가 쓴다 — 예전 /design-system 미리 보기(#9, e998567 에서 지움)의 것을 옮겼다
import type {
  FigmaTokens,
  FigmaVariable,
} from '@/styles/tokens/figma-tokens.schema';
import {
  BRAND_COLLECTION,
  COLOR_COLLECTION,
  COMPONENT_COLLECTION,
  cssName,
  glassDeclarations,
  groupOf,
  isUnfilledOnBrand,
  numberUnit,
  ON_BRAND_MODE,
  SEMANTIC_COLLECTION,
  semanticThemeName,
  shadowLayers,
  shadowToken,
  typoClassName,
  typoValues,
} from '@/styles/tokens/token-names';

/** 크기 토큰 묶음 — Figma 문서 프레임 "Scale & Elevation" 의 순서 */
export const SCALE_GROUPS = [
  'spacing',
  'radius',
  'opacity',
  'dimension',
] as const;
export type ScaleGroup = (typeof SCALE_GROUPS)[number];

/** 모드 값 하나를 화면에 적을 글자로 — 다른 변수를 가리키면 그 변수 이름 */
function displayValue(variable: FigmaVariable, mode: string) {
  const value = variable.values[mode];
  if (typeof value === 'object') return value.alias.split(':')[1];
  if (typeof value === 'number') return `${value}${numberUnit(variable.name)}`;
  return value ?? '';
}

function collection(tokens: FigmaTokens, name: string) {
  return tokens.collections.find((c) => c.name === name);
}

/** 토큰 JSON → 미리 보기 화면이 그릴 목록 */
export function toPreview(tokens: FigmaTokens) {
  const color = collection(tokens, COLOR_COLLECTION);
  const status = collection(tokens, SEMANTIC_COLLECTION);
  // 값은 tokens.css 와 같게 그 변수가 속한 컬렉션의 기본 모드로 고른다
  const scaleVariables = tokens.collections.flatMap((c) =>
    c.variables.map((variable) => ({
      variable,
      collection: c.name,
      mode: c.defaultMode,
    })),
  );
  const brand = collection(tokens, BRAND_COLLECTION);
  const component = collection(tokens, COMPONENT_COLLECTION);

  return {
    title: tokens.source.file,
    exportedAt: tokens.source.exportedAt,
    colors:
      color === undefined
        ? []
        : color.variables.map((v) => ({
            name: v.name,
            cssVar: cssName(v, COLOR_COLLECTION),
            value: displayValue(v, color.defaultMode),
          })),
    brandColors:
      brand === undefined
        ? []
        : brand.variables.map((v) => ({
            name: v.name,
            cssVar: cssName(v, brand.name),
            value: displayValue(v, brand.defaultMode),
          })),
    componentModes: component === undefined ? [] : component.modes,
    // Component 토큰 — 색은 모드마다 칠해 보이고, 숫자는 CSS 변수 이름과 모드별 값을 적는다.
    // On Brand 값이 비어(0) tokens.css 가 Default 를 쓰는 토큰은 그렇게 적는다
    componentTokens:
      component === undefined
        ? []
        : component.variables.map((v) => {
            const name = cssName(v, component.name);
            return {
              name: v.name,
              isColor: v.type === 'COLOR',
              cssVar: name,
              values: component.modes.map((mode) =>
                mode === ON_BRAND_MODE && isUnfilledOnBrand(v)
                  ? `미입력 → Default ${displayValue(v, component.defaultMode)}`
                  : displayValue(v, mode),
              ),
            };
          }),
    statusModes: status === undefined ? [] : status.modes,
    statuses:
      status === undefined
        ? []
        : status.variables.map((v) => ({
            name: v.name,
            cssVar: cssName(v, SEMANTIC_COLLECTION),
            className: semanticThemeName(v).replace('--color-', ''),
            values: status.modes.map((mode) => displayValue(v, mode)),
          })),
    scales: SCALE_GROUPS.map((group) => ({
      group,
      items: scaleVariables
        .filter(({ variable }) => groupOf(variable.name) === group)
        .map(({ variable, collection, mode }) => ({
          name: variable.name,
          cssVar: cssName(variable, collection),
          value: displayValue(variable, mode),
        })),
    })),
    typography: tokens.textStyles.map((style) => ({
      name: style.name,
      className: typoClassName(style),
      values: typoValues(style),
    })),
    glasses: tokens.effectStyles.flatMap((style) => {
      const declarations = glassDeclarations(style);
      if (declarations.length === 0) return [];
      return [
        { name: style.name, declarations: declarations.map((d) => d.trim()) },
      ];
    }),
    shadows: tokens.effectStyles.flatMap((style) => {
      const token = shadowToken(style);
      if (!token) return [];
      const isDrop = token.namespace === 'drop-shadow';
      const layers = shadowLayers(style, !isDrop);
      return [
        {
          name: style.name,
          className: `${token.namespace}-${token.name}`,
          // filter 의 drop-shadow() 는 겹 하나만 받아 겹마다 나눈다
          style: isDrop
            ? { filter: layers.map((l) => `drop-shadow(${l})`).join(' ') }
            : { boxShadow: layers.join(', ') },
        },
      ];
    }),
  };
}

export type DesignSystemPreviewData = ReturnType<typeof toPreview>;

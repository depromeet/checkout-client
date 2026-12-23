// 잡으려는 실패:
// - JSON 만 바꾸고 앱 토큰(`packages/shared/src/design-tokens.ts`)을 다시 만들지 않아 앱 값이 웹과 어긋나는 것
// - 앱 토큰의 색(원색 · 의미 색) · 그림자가 웹 `tokens.css` 와 다른 것(같은 이름이 다른 값, 한쪽에만 있는 이름)
// - 의미 색이 원색을 가리킬 때 앱에 `var()` 나 별칭 이름이 그대로 들어가는 것
// - 웹 단위(em · %)를 RN 단위(pt · 0~1)로 옮기지 않은 것
// - 여러 겹 drop-shadow 를 쉼표로 이어 RN `filter` 가 읽지 못하는 것
import { describe, expect, it } from 'vitest';

import { designTokens } from '@checkout/shared';

import { appTokens, buildAppTokensTs } from '@/styles/tokens/app-tokens';
import {
  readAppTokensTs,
  readFigmaTokens,
  readTokensCss,
} from '@/styles/tokens/build-tokens';
import type { FigmaTokens } from '@/styles/tokens/figma-tokens.schema';

function tokens(overrides: Partial<FigmaTokens> = {}): FigmaTokens {
  return {
    source: { file: '시험', exportedAt: '2026-12-22T00:00:00.000Z' },
    collections: [
      {
        name: 'Color',
        modes: ['Value'],
        defaultMode: 'Value',
        variables: [
          {
            name: 'gray/400',
            type: 'COLOR',
            values: { Value: '#989BA2' },
            codeSyntax: { WEB: 'var(--color-gray-400)' },
          },
        ],
      },
      {
        name: 'Status',
        modes: ['Light'],
        defaultMode: 'Light',
        variables: [
          {
            name: 'foreground/inactive/primary',
            type: 'COLOR',
            values: { Light: { alias: 'Color:gray/400' } },
            codeSyntax: { WEB: 'foreground/inactive/primary' },
          },
        ],
      },
      {
        name: 'Scale',
        modes: ['Value'],
        defaultMode: 'Value',
        variables: [
          {
            name: 'spacing/0_5',
            type: 'FLOAT',
            values: { Value: 0.5 },
            codeSyntax: { WEB: 'spacing/0_5' },
          },
          {
            name: 'opacity/52',
            type: 'FLOAT',
            values: { Value: 52 },
            scopes: ['OPACITY'],
          },
          {
            name: 'field/border-focus',
            type: 'FLOAT',
            values: { Value: 1.5 },
            scopes: ['STROKE_FLOAT'],
          },
        ],
      },
    ],
    textStyles: [
      {
        name: 'Heading 2/Bold',
        fontStyle: 'SemiBold',
        fontSize: 20,
        lineHeight: { unit: 'PIXELS', value: 28 },
        letterSpacing: { unit: 'PERCENT', value: -1.2000000476837158 },
      },
    ],
    effectStyles: [],
    ...overrides,
  };
}

describe('appTokens', () => {
  it('의미 색이 원색을 가리키면 그 원색 값이 되고, 키는 웹 색 클래스 이름이다', () => {
    expect(appTokens(tokens()).colors).toEqual({
      'gray-400': '#989BA2',
      'foreground-inactive-primary': '#989BA2',
    });
  });

  it('숫자 토큰은 웹 클래스 이름으로 묶고, opacity 는 0~1 로 바꾼다', () => {
    const app = appTokens(tokens());

    expect(app).toMatchObject({
      spacing: { '0_5': 0.5 },
      opacity: { '52': 0.52 },
      borderWidth: { 'field-border-focus': 1.5 },
    });
  });

  it('글자 스타일은 RN TextStyle 모양이고, 자간은 em 에 글자 크기를 곱한 pt 다', () => {
    expect(appTokens(tokens()).typography).toEqual({
      'heading-2-bold': {
        fontSize: 20,
        lineHeight: 28,
        letterSpacing: -0.24,
        fontWeight: '600',
      },
    });
  });

  it('그림자는 boxShadow 글자로, Drop 묶음은 겹마다 감싼 filter 글자로 나뉘고 유리 효과는 빠진다', () => {
    const layer = (y: number) => ({
      type: 'DROP_SHADOW',
      color: '#17171712',
      offset: { x: 0, y },
      radius: 6,
      spread: -2,
      visible: true,
    });
    const app = appTokens(
      tokens({
        effectStyles: [
          { name: 'Shadow/Normal/Medium', effects: [layer(4), layer(10)] },
          { name: 'Shadow/Drop/Small', effects: [layer(2), layer(4)] },
          { name: 'Glass/Clear', effects: [layer(4)] },
        ],
      }),
    );

    expect(app).toMatchObject({
      shadow: {
        'normal-medium':
          '0px 4px 6px -2px #17171712, 0px 10px 6px -2px #17171712',
      },
      dropShadow: {
        small:
          'drop-shadow(0px 2px 6px #17171712) drop-shadow(0px 4px 6px #17171712)',
      },
    });
    expect(Object.keys(app.shadow)).toEqual(['normal-medium']);
  });

  it('가리킨 변수가 없으면 멈춘다', () => {
    expect(() =>
      appTokens(
        tokens({
          collections: [
            {
              name: 'Status',
              modes: ['Light'],
              defaultMode: 'Light',
              variables: [
                {
                  name: 'foreground/inactive/primary',
                  type: 'COLOR',
                  values: { Light: { alias: 'Color:gray/999' } },
                },
              ],
            },
          ],
        }),
      ),
    ).toThrow('Color:gray/999');
  });

  it('두 변수가 같은 키가 되면 앞 값이 덮이지 않게 멈춘다', () => {
    expect(() =>
      appTokens(
        tokens({
          collections: [
            {
              name: 'Color',
              modes: ['Value'],
              defaultMode: 'Value',
              variables: [
                { name: 'gray/400', type: 'COLOR', values: { Value: '#111' } },
                { name: 'gray 400', type: 'COLOR', values: { Value: '#222' } },
              ],
            },
          ],
        }),
      ),
    ).toThrow('gray-400');
  });
});

describe('packages/shared/src/design-tokens.ts', () => {
  it('figma-tokens.json 에서 다시 만든 결과와 같다 — 다르면 `pnpm --filter @checkout/web tokens`', () => {
    expect(readAppTokensTs()).toBe(buildAppTokensTs(readFigmaTokens()));
  });

  // 아래 둘은 생성기를 거치지 않고 웹 결과물(tokens.css)과 맞대 본다 — 위 시험은 앱 쪽 방식이 웹과 갈라져도 통과한다
  it('원색 · 의미 색이 웹 tokens.css 의 색과 이름 · 값까지 모두 같다', () => {
    const cssColors = cssTokens('--color-');

    expect(Object.keys(cssColors)).toContain('foreground-inactive-primary');
    expect(designTokens.colors).toEqual(cssColors);
  });

  it('그림자가 웹 tokens.css 의 그림자와 모두 같다 — 유리 효과는 빼고, drop-shadow 는 겹마다 감싼다', () => {
    const cssShadows = Object.fromEntries(
      Object.entries(cssTokens('--shadow-')).filter(
        ([name]) => !name.startsWith('glass-'),
      ),
    );
    const cssDropShadows = Object.fromEntries(
      Object.entries(cssTokens('--drop-shadow-')).map(([name, value]) => [
        name,
        value
          .split(', ')
          .map((layer) => `drop-shadow(${layer})`)
          .join(' '),
      ]),
    );

    expect(Object.keys(cssShadows)).toContain('normal-medium');
    expect(designTokens.shadow).toEqual(cssShadows);
    expect(designTokens.dropShadow).toEqual(cssDropShadows);
  });
});

/** 웹 tokens.css 에서 앞말이 같은 변수를 모은다 — `var(--…)` 는 끝까지 따라가 실제 값으로 */
function cssTokens(prefix: string) {
  const values = new Map<string, string>();
  for (const [, name, value] of readTokensCss().matchAll(
    /^ {2}(--[\w-]+): (.+);$/gm,
  )) {
    // 먼저 나온 값이 기본(Light) 값이다 — 뒤의 Dark · On Brand 블록이 같은 이름을 다시 정한다
    if (!values.has(name)) values.set(name, value);
  }

  function follow(value: string): string {
    const reference = value.match(/^var\((--[\w-]+)\)$/);
    if (reference === null) return value;
    const target = values.get(reference[1]);
    if (target === undefined) {
      throw new Error(`tokens.css 에 ${reference[1]} 가 없다`);
    }
    return follow(target);
  }

  return Object.fromEntries(
    [...values]
      .filter(([name]) => name.startsWith(prefix))
      .map(([name, value]) => [name.slice(prefix.length), follow(value)]),
  );
}

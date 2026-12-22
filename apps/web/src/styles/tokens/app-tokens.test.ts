// 잡으려는 실패:
// - JSON 만 바꾸고 앱 토큰(`packages/shared/src/design-tokens.ts`)을 다시 만들지 않아 앱 값이 웹과 어긋나는 것
// - 앱 토큰의 색 키 · 값이 웹 `tokens.css` 와 다른 것(같은 이름이 다른 색)
// - 의미 색이 원색을 가리킬 때 앱에 `var()` 나 별칭 이름이 그대로 들어가는 것
// - 웹 단위(em · %)를 RN 단위(pt · 0~1)로 옮기지 않은 것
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

  it('원색 값이 웹 tokens.css 의 같은 이름 색과 같다', () => {
    const cssColors = Object.fromEntries(
      [...readTokensCss().matchAll(/--color-([\w-]+): (#[0-9A-Fa-f]+);/g)].map(
        ([, name, value]) => [name, value],
      ),
    );

    expect(Object.keys(cssColors).length).toBeGreaterThan(0);
    for (const [name, value] of Object.entries(cssColors)) {
      expect(designTokens.colors).toHaveProperty([name], value);
    }
  });
});

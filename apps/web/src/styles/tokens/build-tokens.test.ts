// 잡으려는 실패: Figma 토큰을 CSS 로 옮기면서 값·이름이 시안과 어긋나거나, JSON 만 바꾸고 tokens.css 를 다시 만들지 않는 것
import { describe, expect, it } from 'vitest';

import {
  buildTokensCss,
  readFigmaTokens,
  readTokensCss,
} from '@/styles/tokens/build-tokens';
import type { FigmaTokens } from '@/styles/tokens/figma-tokens.schema';

function tokens(overrides: Partial<FigmaTokens> = {}): FigmaTokens {
  return {
    source: { file: '시험', exportedAt: '2026-11-30T00:00:00.000Z' },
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
        name: 'Scale',
        modes: ['Value'],
        defaultMode: 'Value',
        variables: [
          {
            name: 'spacing/4',
            type: 'FLOAT',
            values: { Value: 4 },
            codeSyntax: { WEB: 'var(--spacing-4)' },
          },
          {
            name: 'opacity/52',
            type: 'FLOAT',
            values: { Value: 52 },
            codeSyntax: { WEB: 'var(--opacity-52)' },
          },
          {
            name: 'grid/columns-mobile',
            type: 'FLOAT',
            values: { Value: 4 },
            codeSyntax: { WEB: 'var(--grid-columns-mobile)' },
          },
          { name: 'grid/gutter', type: 'FLOAT', values: { Value: 12 } },
        ],
      },
      {
        name: 'Status',
        modes: ['Light', 'Dark'],
        defaultMode: 'Light',
        variables: [
          {
            name: 'foreground/inactive/primary',
            type: 'COLOR',
            values: {
              Light: { alias: 'Color:gray/400' },
              Dark: '#5A5C63',
            },
            codeSyntax: {
              WEB: 'var(--semantic-foreground-inactive-primary)',
            },
          },
        ],
      },
    ],
    textStyles: [
      {
        name: 'Body 1 Normal/Bold',
        fontStyle: 'SemiBold',
        fontSize: 16,
        lineHeight: { unit: 'PIXELS', value: 24 },
        letterSpacing: { unit: 'PERCENT', value: 0.5699999928474426 },
      },
    ],
    effectStyles: [
      {
        name: 'Shadow/Drop/Small',
        effects: [
          {
            type: 'DROP_SHADOW',
            color: '#17171708',
            offset: { x: 0, y: 2 },
            radius: 1,
            spread: 0,
            visible: true,
          },
        ],
      },
    ],
    ...overrides,
  };
}

describe('buildTokensCss', () => {
  it('원색 · 간격은 Tailwind 테마에, 그 밖의 숫자는 단위를 붙여 :root 변수로 둔다', () => {
    const css = buildTokensCss(tokens());

    expect(css).toContain('--color-gray-400: #989BA2;');
    expect(css).toContain('--spacing-4: 4px;');
    expect(css).toContain('--opacity-52: 52%;');
    expect(css).toContain('--grid-columns-mobile: 4;');
  });

  it('웹 이름이 없는 변수는 Figma 이름에서 이름을 만든다', () => {
    expect(buildTokensCss(tokens())).toContain('--grid-gutter: 12px;');
  });

  it('웹 이름이 없는 원색도 --color- 이름으로 테마에 넣어 색 클래스가 생기고, 그 색을 가리키는 값도 같은 이름을 쓴다', () => {
    const base = tokens();
    const [color, scale, status] = base.collections;
    const css = buildTokensCss({
      ...base,
      collections: [
        {
          ...color,
          variables: [
            ...color.variables,
            {
              name: 'primary/500',
              type: 'COLOR',
              values: { Value: '#FF4524' },
              codeSyntax: {},
            },
          ],
        },
        scale,
        {
          ...status,
          variables: [
            {
              ...status.variables[0],
              values: {
                Light: { alias: 'Color:primary/500' },
                Dark: '#000000',
              },
            },
          ],
        },
      ],
    });

    expect(css).toMatch(/@theme static \{[^}]*--color-primary-500: #FF4524;/);
    expect(css).toContain(
      '--semantic-foreground-inactive-primary: var(--color-primary-500);',
    );
  });

  it('의미 색은 Light 를 기본, Dark 를 속성 아래 두고, 다른 변수를 가리키면 그 변수를 쓴다', () => {
    const css = buildTokensCss(tokens());

    expect(css).toMatch(
      /:root \{[^}]*--semantic-foreground-inactive-primary: var\(--color-gray-400\);/,
    );
    expect(css).toMatch(
      /\[data-theme='dark'\] \{[^}]*--semantic-foreground-inactive-primary: #5A5C63;/,
    );
    expect(css).toContain(
      '--color-foreground-inactive-primary: var(--semantic-foreground-inactive-primary);',
    );
  });

  it('글자 스타일은 실제 굵기(SemiBold → 600)와 em 자간으로 클래스 하나가 된다', () => {
    expect(buildTokensCss(tokens())).toContain(
      [
        '@utility typo-body-1-normal-bold {',
        '  font-size: 16px;',
        '  line-height: 24px;',
        '  letter-spacing: 0.0057em;',
        '  font-weight: 600;',
        '}',
      ].join('\n'),
    );
  });

  it('dimension 은 테마 변수로 두고 간격이 아닌 크기 클래스(size- · w- · h-dimension-*)로만 쓴다', () => {
    const base = tokens();
    const [color, scale, status] = base.collections;
    const css = buildTokensCss({
      ...base,
      collections: [
        color,
        {
          ...scale,
          variables: [
            {
              name: 'dimension/18',
              type: 'FLOAT',
              values: { Value: 18 },
              codeSyntax: { WEB: 'var(--dimension-18)' },
            },
          ],
        },
        status,
      ],
    });

    expect(css).toMatch(/@theme static \{[^}]*--dimension-18: 18px;/);
    expect(css).toContain('@utility size-dimension-* {');
    expect(css).not.toContain('--spacing-18');
  });

  it('Drop 묶음 그림자는 filter 용 drop-shadow 토큰이 된다', () => {
    expect(buildTokensCss(tokens())).toContain(
      '--drop-shadow-small: 0px 2px 1px #17171708;',
    );
  });

  it('모르는 굵기 · 없는 변수를 가리키면 조용히 넘어가지 않고 멈춘다', () => {
    const base = tokens();

    expect(() =>
      buildTokensCss({
        ...base,
        textStyles: [{ ...base.textStyles[0], fontStyle: 'Black' }],
      }),
    ).toThrow('굵기 Black');

    const [color, scale, status] = base.collections;
    expect(() =>
      buildTokensCss({
        ...base,
        collections: [
          color,
          scale,
          {
            ...status,
            variables: [
              {
                ...status.variables[0],
                values: { Light: { alias: 'Color:없음' }, Dark: '#000000' },
              },
            ],
          },
        ],
      }),
    ).toThrow('Color:없음');
  });
});

describe('tokens.css', () => {
  it('figma-tokens.json 에서 다시 만든 결과와 같다 — 다르면 `pnpm --filter @checkout/web tokens`', () => {
    expect(readTokensCss()).toBe(buildTokensCss(readFigmaTokens()));
  });
});

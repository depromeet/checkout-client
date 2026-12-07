// 잡으려는 실패: 토큰 JSON 을 토큰 페이지 목록으로 옮기면서 값 · 이름 · 모드가 어긋나는 것
import { describe, expect, it } from 'vitest';

import type { FigmaTokens } from '@/styles/tokens/figma-tokens.schema';
import { toPreview } from '@/styles/tokens/preview/utils';

const tokens: FigmaTokens = {
  source: { file: '시험 파일', exportedAt: '2026-11-30T00:00:00.000Z' },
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
          name: 'opacity/52',
          type: 'FLOAT',
          values: { Value: 52 },
          codeSyntax: { WEB: 'var(--opacity-52)' },
        },
        {
          name: 'dimension/18',
          type: 'FLOAT',
          values: { Value: 18 },
          codeSyntax: { WEB: 'var(--dimension-18)' },
        },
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
          values: { Light: { alias: 'Color:gray/400' }, Dark: '#5A5C63' },
          codeSyntax: { WEB: 'var(--semantic-foreground-inactive-primary)' },
        },
      ],
    },
  ],
  textStyles: [],
  effectStyles: [
    {
      name: 'Shadow/Drop/Small',
      effects: [
        {
          type: 'DROP_SHADOW',
          color: '#17171708',
          offset: { x: 0, y: 2 },
          radius: 1,
          visible: true,
        },
        {
          type: 'DROP_SHADOW',
          color: '#17171708',
          offset: { x: 0, y: 4 },
          radius: 2.5,
          visible: true,
        },
      ],
    },
  ],
};

describe('toPreview', () => {
  const preview = toPreview(tokens);

  it('의미 색은 모드마다 값을 두고, 다른 변수를 가리키면 그 변수 이름을 보인다', () => {
    expect(preview.statusModes).toEqual(['Light', 'Dark']);
    expect(preview.statuses[0]).toMatchObject({
      className: 'foreground-inactive-primary',
      values: ['gray/400', '#5A5C63'],
    });
  });

  it('크기 토큰은 묶음별로 단위를 붙여 나눈다', () => {
    const byGroup = Object.fromEntries(
      preview.scales.map((s) => [s.group, s.items.map((i) => i.value)]),
    );
    expect(byGroup.opacity).toEqual(['52%']);
    expect(byGroup.dimension).toEqual(['18px']);
    expect(byGroup.spacing).toEqual([]);
  });

  it('모드가 여럿인 크기 토큰은 tokens.css 처럼 컬렉션 기본 모드 값을 보인다', () => {
    const [color, scale, status] = tokens.collections;
    const preview = toPreview({
      ...tokens,
      collections: [
        color,
        {
          ...scale,
          modes: ['Value', 'Compact'],
          defaultMode: 'Compact',
          variables: [
            {
              name: 'spacing/4',
              type: 'FLOAT',
              values: { Value: 4, Compact: 2 },
              codeSyntax: { WEB: 'var(--spacing-4)' },
            },
          ],
        },
        status,
      ],
    });

    const spacing = preview.scales.find((s) => s.group === 'spacing');
    if (spacing === undefined) throw new Error('spacing 묶음이 없다');
    expect(spacing.items.map((i) => i.value)).toEqual(['2px']);
  });

  it('Component 토큰은 모드마다 값을 두고, 숫자는 쓰임 범위의 변수 이름을 보인다 — 빈 On Brand 값은 Default 를 쓴다고 적는다', () => {
    const preview = toPreview({
      ...tokens,
      collections: [
        ...tokens.collections,
        {
          name: 'Component',
          modes: ['Default', 'On Brand'],
          defaultMode: 'Default',
          variables: [
            {
              name: 'button/radius',
              type: 'FLOAT',
              values: { Default: 12, 'On Brand': 999 },
              scopes: ['CORNER_RADIUS'],
            },
            {
              name: 'chat-bubble/radius',
              type: 'FLOAT',
              values: { Default: 12, 'On Brand': 0 },
              scopes: ['CORNER_RADIUS'],
            },
          ],
        },
      ],
    });

    expect(preview.componentModes).toEqual(['Default', 'On Brand']);
    expect(preview.componentTokens[0]).toMatchObject({
      isColor: false,
      cssVar: '--radius-button-radius',
      values: ['12px', '999px'],
    });
    expect(preview.componentTokens[1].values).toEqual([
      '12px',
      '미입력 → Default 12px',
    ]);
  });

  it('drop-shadow 는 겹마다 drop-shadow() 로 나눠 그린다', () => {
    expect(preview.shadows[0]).toEqual({
      name: 'Shadow/Drop/Small',
      className: 'drop-shadow-small',
      style: {
        filter:
          'drop-shadow(0px 2px 1px #17171708) drop-shadow(0px 4px 2.5px #17171708)',
      },
    });
  });
});

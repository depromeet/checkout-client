import type { CSSProperties } from 'react';

import { PreviewSection } from '@/styles/tokens/preview/PreviewSection';
import type {
  DesignSystemPreviewData,
  ScaleGroup,
} from '@/styles/tokens/preview/utils';

/** 묶음마다 값을 보여 주는 모양 — 간격은 막대 길이, 반경은 모서리, 투명도는 검정의 진하기, dimension 은 정사각형 크기 */
const SAMPLE_STYLE: Record<ScaleGroup, (cssVar: string) => CSSProperties> = {
  spacing: (cssVar) => ({
    width: `var(${cssVar})`,
    height: 'var(--spacing-8)',
  }),
  radius: (cssVar) => ({ borderRadius: `var(${cssVar})` }),
  opacity: (cssVar) => ({ opacity: `var(${cssVar})` }),
  dimension: (cssVar) => ({
    width: `var(${cssVar})`,
    height: `var(${cssVar})`,
  }),
};

/** Figma 문서 프레임의 칸 이름 */
const GROUP_TITLES: Record<ScaleGroup, string> = {
  spacing: 'Spacing',
  radius: 'Radius',
  opacity: 'Opacity',
  dimension: 'Dimension',
};

/** 반경 · 투명도 견본은 상자가 있어야 보인다 */
const BOXED_GROUPS: ScaleGroup[] = ['radius', 'opacity'];

interface ScaleSectionProps {
  scales: DesignSystemPreviewData['scales'];
}

export function ScaleSection({ scales }: ScaleSectionProps) {
  return (
    <>
      {scales.map(({ group, items }) => (
        <PreviewSection key={group} id={group} title={GROUP_TITLES[group]}>
          <ul className="flex flex-wrap items-end gap-16">
            {items.map((item) => (
              <li key={item.name} className="flex flex-col gap-4">
                <div
                  className={
                    BOXED_GROUPS.includes(group)
                      ? 'size-dimension-48 border border-gray-300 bg-gray-800'
                      : 'bg-gray-800'
                  }
                  style={SAMPLE_STYLE[group](item.cssVar)}
                />
                <p className="typo-caption-1-bold">{item.name}</p>
                <p className="typo-caption-2-regular text-gray-500">
                  {item.value}
                </p>
              </li>
            ))}
          </ul>
        </PreviewSection>
      ))}
    </>
  );
}

import type { ReactNode } from 'react';

export interface IconProps {
  /** 크기는 `size-dimension-*` 로 준다. 안 주면 시안 크기(viewBox) 그대로 */
  className?: string;
}

/** 시안 `Icon/<이름>` 세트의 Weight — Regular 기본 UI · Fill 선택 상태 · Bold 강조 */
export type IconWeight = 'regular' | 'fill' | 'bold';

export interface WeightIconProps extends IconProps {
  weight?: IconWeight;
}

interface SvgIconProps extends IconProps {
  viewBox: string;
  children: ReactNode;
}

/**
 * `icons/` 는 디자인 시스템 `Icon/<이름>` 세트(Phosphor Icons) — weight props 하나로 Regular · Fill · Bold 를 고른다.
 * weight 가 없는 것은 세트가 아닌 자리표시(`PlaceholderIcon`) 하나다.
 * 아이콘 바탕 — 글자색(`currentColor`)으로 칠하고, 화면 낭독기에는 숨긴다.
 * 뜻이 있는 아이콘은 감싼 버튼 · 링크가 이름(`aria-label` · 글자)을 갖는다.
 */
export function SvgIcon({ viewBox, className, children }: SvgIconProps) {
  const [, , width, height] = viewBox.split(' ');

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={viewBox}
      width={width}
      height={height}
      fill="currentColor"
      className={className}
    >
      {children}
    </svg>
  );
}

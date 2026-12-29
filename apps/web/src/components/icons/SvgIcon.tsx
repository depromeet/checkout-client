import type { ReactNode } from 'react';

export interface IconProps {
  /** 크기는 `size-dimension-*` 로 준다. 안 주면 시안 크기(viewBox) 그대로 */
  className?: string;
}

/** 시안 `Icon/<이름>` 세트의 Fill=True(선택 · 켜짐 상태) — 그 변형이 있는 아이콘만 받는다 */
export interface FillIconProps extends IconProps {
  fill?: boolean;
}

interface SvgIconProps extends IconProps {
  viewBox: string;
  children: ReactNode;
}

/**
 * `icons/` 는 디자인 시스템 `Icon/<이름>` 세트 — 생성 파일(`figma-export/icons-to-tsx.mjs`).
 * 세트마다 Fill=False 가 기본이고, Fill=True 가 있는 세트(bookmark-simple · chat · check-circle · folder-simple · info · user · warning-circle)만 `fill` props 를 갖는다.
 * 시안에 Fill=True 가 더 있어도(paper-plane-right · sparkle · squares-four) 쓰는 곳이 생길 때 옮긴다 —
 * 2026-12-23 시안의 `shop` 세트와 `check` 의 Bold=True 도 같다(`CheckIcon` 은 Bold=False 모양).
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

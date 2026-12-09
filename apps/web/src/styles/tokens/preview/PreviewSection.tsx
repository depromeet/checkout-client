import type { ReactNode } from 'react';

interface PreviewSectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

/** 미리 보기의 한 칸 — 제목은 Figma 문서 프레임의 이름을 그대로 쓴다 */
export function PreviewSection({ id, title, children }: PreviewSectionProps) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-16">
      <h2 id={id} className="typo-title-3-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

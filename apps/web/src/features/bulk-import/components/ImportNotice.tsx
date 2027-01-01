/**
 * 가져오기를 이어 갈 수 없을 때의 화면 — 제목 · 설명과 아래 버튼 (시안 `IMPORT-08 · 링크 찾는 중` 예외 5162:12308 · 5162:12385 · 5162:12636 · 5200:13420).
 */
import type { ReactNode } from 'react';

import { Cta, type CtaVariant } from '@/components/cta/Cta';

interface ImportNoticeProps {
  title: string;
  description: string;
  /** 시안 기본 Single. 버튼이 둘이면 Vertical */
  actionsVariant?: CtaVariant;
  actions: ReactNode;
}

export function ImportNotice({
  title,
  description,
  actionsVariant,
  actions,
}: ImportNoticeProps) {
  return (
    <>
      <div role="alert" className="flex flex-1 flex-col gap-12 px-20 py-24">
        <h2 className="typo-heading-1-bold text-gray-850">{title}</h2>
        <p className="typo-body-1-normal-medium text-gray-400">{description}</p>
      </div>
      <Cta variant={actionsVariant} safeArea className="sticky bottom-0">
        {actions}
      </Cta>
    </>
  );
}

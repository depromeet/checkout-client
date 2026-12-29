/** 한 번에 담기에서 새로 담은 것이 없을 때의 안내 — 못 담음 · 모두 이미 담음 */
import type { ReactNode } from 'react';

import { Cta } from '@/components/cta/Cta';

interface ImportBatchNoticeProps {
  title: string;
  description: string;
  /** 화면 아래 버튼 */
  action: ReactNode;
}

export function ImportBatchNotice({
  title,
  description,
  action,
}: ImportBatchNoticeProps) {
  return (
    <>
      <div role="status" className="flex flex-1 flex-col gap-12 px-20 py-24">
        <h2 className="typo-heading-1-bold text-gray-850">{title}</h2>
        <p className="typo-body-1-normal-medium text-gray-400">{description}</p>
      </div>
      <Cta safeArea data-bottom-bar className="sticky bottom-0">
        {action}
      </Cta>
    </>
  );
}

/**
 * 외부 AI 전송 동의를 철회한 동안 보이는 안내 줄 (PRD COMMON-03, 시안 `alert` Secondary — 챗봇 3009:21700 · 가져오기 2912:18565).
 * 챗봇은 입력창 위, 가져오기는 목록 맨 위에 둔다. 모양은 같고 안내 문구만 화면마다 달라 `children` 으로 받는다.
 * 안쪽 위 12 · 좌우 16 · 아래 16 · 사이 6 · 모서리 12 · 바탕 secondary-50. 첫 줄은 info 채운 아이콘 20(위 2) · 사이 8 · 글 `Body 2 Reading/Medium` gray-600,
 * 아래 줄 오른쪽에 [다시 동의하기] Button Small · Action.
 */
import type { ReactNode } from 'react';

import { Button } from '@/components/button/Button';
import { InfoIcon } from '@/components/icons/InfoIcon';
import { CONSENT_REQUIRED_COPY } from '@/features/consent/consent-copy';

interface ConsentWithdrawnNoticeProps {
  /** 안내 문구 */
  children: ReactNode;
  /** [다시 동의하기] — 그 화면에서 다시 동의 확인 창을 띄운다 */
  onReagree: () => void;
}

export function ConsentWithdrawnNotice({
  children,
  onReagree,
}: ConsentWithdrawnNoticeProps) {
  return (
    <div className="flex flex-col items-end gap-6 rounded-12 bg-secondary-50 px-16 pt-12 pb-16">
      <p className="flex w-full gap-8 typo-body-2-reading-medium text-gray-600">
        <InfoIcon
          fill
          className="mt-2 size-dimension-20 shrink-0 text-secondary-500"
        />
        {children}
      </p>
      <Button type="button" variant="action" size="small" onClick={onReagree}>
        {CONSENT_REQUIRED_COPY.reagree}
      </Button>
    </div>
  );
}

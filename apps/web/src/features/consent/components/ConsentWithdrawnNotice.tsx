/**
 * 외부 AI 전송 동의를 철회한 동안 보이는 안내 줄 (PRD COMMON-03, 시안 `alert` Secondary — 챗봇 3009:21700 · 가져오기 2912:18565).
 * 챗봇은 입력창 위, 가져오기는 목록 맨 위에 둔다. 모양(`Alert`)은 같고 안내 문구만 화면마다 달라 `children` 으로 받는다.
 * 아래 줄 오른쪽에 [다시 동의하기] Button Small · Action.
 */
import type { ReactNode } from 'react';

import { Alert } from '@/components/alert/Alert';
import { Button } from '@/components/button/Button';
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
    <Alert
      action={
        <Button type="button" variant="action" size="small" onClick={onReagree}>
          {CONSENT_REQUIRED_COPY.reagree}
        </Button>
      }
    >
      {children}
    </Alert>
  );
}

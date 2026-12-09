/**
 * 외부 AI 전송 동의를 철회한 동안 입력창 위에 두는 안내 (PRD COMMON-03, 시안 3009:21700 `alert` Secondary).
 * 안쪽 위 12 · 좌우 16 · 아래 16 · 사이 6 · 모서리 12 · 바탕 secondary-50. 첫 줄은 info 채운 아이콘 20(위 2) · 사이 8 · 글 `Body 2 Reading/Medium` gray-600,
 * 아래 줄 오른쪽에 [다시 동의하기] Button Small · Action.
 */
import { Button } from '@/components/button/Button';
import { InfoIcon } from '@/components/icons/InfoIcon';
import { CHAT_COPY } from '@/features/chat/chat-copy';

interface ConsentWithdrawnNoticeProps {
  /** [다시 동의하기] — 그 화면에서 다시 동의 확인 창을 띄운다 */
  onReagree: () => void;
}

export function ConsentWithdrawnNotice({
  onReagree,
}: ConsentWithdrawnNoticeProps) {
  return (
    <div className="flex flex-col items-end gap-6 rounded-12 bg-secondary-50 px-16 pt-12 pb-16">
      <p className="flex w-full gap-8 typo-body-2-reading-medium text-gray-600">
        <InfoIcon
          fill
          className="mt-2 size-dimension-20 shrink-0 text-secondary-500"
        />
        {CHAT_COPY.consentWithdrawnNotice}
      </p>
      <Button type="button" variant="action" size="small" onClick={onReagree}>
        {CHAT_COPY.reagree}
      </Button>
    </div>
  );
}

/**
 * 정리 중 안내 — 마지막 답변 아래에 붙는다 (서버 스펙 2절 "정리 중 안내").
 * 시안 `Chat Notice / Align=Left`(3015:27793): `dots-three` 16 · 사이 6 · 위아래 2 · `Label 2/Medium` gray-400, 바탕 없음.
 * ⚠️ 아이콘 색은 시안에 값이 없어 글자 색을 따른다.
 */
import { DotsThreeIcon } from '@/components/icons/DotsThreeIcon';
import { CHAT_COPY } from '@/features/chat/chat-copy';

export function ProcessingNotice() {
  return (
    <p className="flex items-center gap-6 py-2 typo-label-2-medium text-gray-400">
      <DotsThreeIcon className="size-dimension-16 shrink-0" />
      {CHAT_COPY.processingNotice}
    </p>
  );
}

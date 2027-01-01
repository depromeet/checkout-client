/**
 * 관련 저장물의 저장일. 이미지면 앞에 "이미지"를 붙인다 — `Caption 1/Medium` gray-300 (시안 `Source Card`). 시안 모양(`2026.11.20`)의 한국 시간 날짜(결정 기록 0017).
 */
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { formatKoreaDate } from '@/lib/korea-date';

interface SavedDateProps {
  savedAt: string;
  isImage: boolean;
}

export function SavedDate({ savedAt, isImage }: SavedDateProps) {
  return (
    <span className="typo-caption-1-medium text-gray-300">
      {isImage && `${CHAT_COPY.imageLabel} · `}
      {formatKoreaDate(savedAt)}
    </span>
  );
}

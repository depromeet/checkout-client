/**
 * 관련 저장물의 저장일 — `Caption 1/Medium` gray-300 (시안 `Source Card`). 시안 모양(`2026.11.20`)의 한국 시간 날짜(결정 기록 0017).
 */
import { formatKoreaDate } from '@/lib/korea-date';

interface SavedDateProps {
  savedAt: string;
}

export function SavedDate({ savedAt }: SavedDateProps) {
  return (
    <span className="typo-caption-1-medium text-gray-300">
      {formatKoreaDate(savedAt)}
    </span>
  );
}

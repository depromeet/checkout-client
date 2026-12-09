/**
 * 관련 저장물의 저장일 — `Caption 1/Medium` gray-300 (시안 `Source Card`).
 */
import { formatSavedDate } from '@/features/chat/utils';

interface SavedDateProps {
  savedAt: string;
}

export function SavedDate({ savedAt }: SavedDateProps) {
  return (
    <span className="typo-caption-1-medium text-gray-300">
      {formatSavedDate(savedAt)}
    </span>
  );
}

/**
 * 정리 상태 목록을 받지 못했을 때 — 실패를 빈 목록으로 그리지 않는다.
 * ⚠️ 임시: 가져오기 시안 · PRD 4-1 에 문구가 없어 PRD 4-3 컬렉션의 '불러오기 실패' 문구를 그대로 쓴다 — 디자인 확인 필요.
 */
import { Button } from '@/components/button/Button';

interface ImportLoadErrorProps {
  onRetry: () => void;
}

export function ImportLoadError({ onRetry }: ImportLoadErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-16 py-40 text-center"
    >
      <div className="flex flex-col gap-4">
        <p className="typo-body-1-normal-bold text-gray-900">
          정보를 불러오지 못했어요.
        </p>
        <p className="typo-label-1-normal-regular text-gray-500">
          잠시 후 다시 시도해 주세요.
        </p>
      </div>
      <Button variant="outlined" size="small" onClick={onRetry}>
        다시 불러오기
      </Button>
    </div>
  );
}

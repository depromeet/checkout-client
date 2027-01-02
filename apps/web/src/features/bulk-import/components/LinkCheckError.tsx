/** 이미 담은 링크를 확인하지 못했을 때 — 시안이 없어 조회 실패(`QueryErrorFallback`)와 같은 모양으로 알린다 */
import { Button } from '@/components/button/Button';
import { SessionExpiredError } from '@/lib/api/api-error';

interface LinkCheckErrorProps {
  error: Error;
  onRetry: () => void;
}

export function LinkCheckError({ error, onRetry }: LinkCheckErrorProps) {
  // 로그인 화면으로 옮기는 중이다
  if (error instanceof SessionExpiredError) return null;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-12 px-20 py-16">
      <p
        role="alert"
        className="text-center typo-body-2-normal-medium text-foreground-negative-primary"
      >
        {error.message}
      </p>
      <Button variant="outlined" size="medium" onClick={onRetry}>
        다시 시도하기
      </Button>
    </div>
  );
}

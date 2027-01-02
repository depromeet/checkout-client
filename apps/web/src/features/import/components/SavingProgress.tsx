/** 담는 중 화면의 내용 — 시안 `IMPORT-09 · 한 번에 가져오기`(5221:13618) · 준비 중(7123:13583) · 일부 중복(5315:10762) */
import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import { BATCH_TYPE_NAME } from '@/features/import/utils';

interface SavingProgressProps {
  type: ImportBatch['type'];
  /** 실제로 담는 개수 — 담을 수 없는 것과 중복은 뺀 수다 */
  count: number;
  /** 뺀 중복 수 — 0 이면 알리지 않는다 */
  duplicateCount: number;
  percent: number;
  /** 제목 아래 진행 글 — "57% 완료" · "준비 중 8/20" */
  progressLabel: string;
  /** [컬렉션으로 이동] */
  onLeave: () => void;
}

export function SavingProgress({
  type,
  count,
  duplicateCount,
  percent,
  progressLabel,
  onLeave,
}: SavingProgressProps) {
  return (
    <>
      <div className="flex flex-1 flex-col items-center gap-40 px-20 py-24">
        <div className="flex w-full flex-col gap-12">
          <h2 className="typo-heading-1-bold text-gray-850">
            {duplicateCount > 0 ? (
              <>
                중복 {duplicateCount}개를 제외한 <br />
                {BATCH_TYPE_NAME[type]} {count}개를 담고 있어요
              </>
            ) : (
              <>
                {BATCH_TYPE_NAME[type]} {count}개를 <br />
                담고 있어요
              </>
            )}
          </h2>
          <p
            role="progressbar"
            aria-label="진행 상황"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={progressLabel}
            className="typo-body-1-normal-medium text-primary-500"
          >
            {progressLabel}
          </p>
        </div>
        {/* ⚠️ 임시: 시안의 그림 자리가 비어 있어 회색 원으로 둔다 — 그림을 받으면 바꾼다. C-56 예외: 200 은 크기 토큰에 없다(시안 값) */}
        <div
          aria-hidden="true"
          className="size-[200px] rounded-full bg-gray-50"
        />
      </div>
      <Cta
        variant="vertical"
        safeArea
        data-bottom-bar
        className="sticky bottom-0"
      >
        <p className="py-4 text-center typo-label-1-normal-medium text-gray-400">
          컬렉션으로 이동해도 계속 담아요.
        </p>
        <Button onClick={onLeave}>컬렉션으로 이동</Button>
      </Cta>
    </>
  );
}

/**
 * 링크 찾는 중 — 시안 `IMPORT-08 · 링크 찾는 중 · 기본`(4865:30004).
 * 시안의 그림 자리는 아직 정해지지 않아 공용 로딩 표시를 둔다. "대화 내역에서"는 카카오톡에만 맞아 다른 곳에서는 뺀다.
 */
import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';
import type { ExportSource } from '@/features/bulk-import/export-file';

interface LinkFindingProps {
  source: ExportSource;
  /** 파일에서 찾은 개수. 아직 읽는 중이면 null */
  foundCount: number | null;
}

export function LinkFinding({ source, foundCount }: LinkFindingProps) {
  return (
    <div className="flex flex-1 flex-col gap-40 px-20 py-24">
      <div role="status" className="flex flex-col gap-12">
        <h2 className="typo-heading-1-bold text-gray-850">
          {source === 'KAKAO_TALK' && (
            <>
              대화 내역에서
              <br />
            </>
          )}
          링크를 찾고 있어요
        </h2>
        {foundCount !== null && (
          <p className="typo-body-1-normal-medium text-primary-500">
            {foundCount}개를 찾았어요
          </p>
        )}
      </div>
      <div className="flex justify-center py-40">
        <LoadingIndicator size={24} />
      </div>
    </div>
  );
}

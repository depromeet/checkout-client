import { InsightFolder } from '@/features/collection/components/InsightFolder';
import { SkeletonShine } from '@/features/collection/components/SkeletonShine';

/** 인사이트를 불러오는 동안의 틀 (시안 5804:28662) */
export function InsightSkeleton() {
  return (
    // ⚠️ C-56 예외: 시안 5804:28662 의 빈 자리 막대 크기
    <div
      aria-hidden="true"
      className="relative h-[180px] overflow-hidden px-20 pt-12"
    >
      <div className="h-[18px] w-[88px] rounded-6 bg-gray-50" />
      <div className="mt-8 h-[22px] w-[172px] rounded-6 bg-gray-50" />
      <div className="mt-6 h-[22px] w-[150px] rounded-6 bg-gray-50" />
      <InsightFolder className="absolute right-[25px] bottom-0 text-gray-50" />
      <SkeletonShine />
    </div>
  );
}

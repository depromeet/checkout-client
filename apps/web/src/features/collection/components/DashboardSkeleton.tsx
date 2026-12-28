/**
 * 대시보드를 불러오는 동안의 틀 (INSIGHT-01, 시안 5804:28662). 제목과 카드 이름은 먼저 보이고 값 자리는 비운다.
 * 빛은 1초 동안 지나가고 1초 쉰다. 움직임 줄이기를 켠 기기에서는 지나가지 않는다.
 */
import { CountCards } from '@/features/collection/components/CountCards';
import { InsightFolder } from '@/features/collection/components/InsightFolder';
import { ShelfPanel } from '@/features/collection/components/ShelfPanel';
import { SkeletonShine } from '@/features/collection/components/SkeletonShine';

/** 휴대폰 화면 아래까지 차는 칸 수 */
const CARD_COUNT = 6;

export function DashboardSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">불러오는 중</span>
      {/* ⚠️ C-56 예외: 시안 5804:28662 의 빈 자리 막대 크기 */}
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
      <div className="px-[22px] py-16">
        <CountCards counts={null} />
      </div>
      <h2 className="px-20 py-16 typo-headline-1-bold text-gray-900">
        카테고리
      </h2>
      <div aria-hidden="true" className="relative overflow-hidden">
        <div className="mx-20 grid grid-cols-2 gap-20 rounded-12 bg-gray-0 p-20">
          {Array.from({ length: CARD_COUNT }, (_, index) => (
            <div key={index} className="relative h-[117px]">
              <ShelfPanel art={null}>
                <div className="mt-[26px] ml-16 h-[18px] w-dimension-32 rounded-6 bg-gray-50" />
                <div className="mt-[7px] ml-16 h-dimension-16 w-[84px] rounded-6 bg-gray-50" />
              </ShelfPanel>
            </div>
          ))}
        </div>
        <SkeletonShine />
      </div>
    </div>
  );
}

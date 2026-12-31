/** 빈 자리 위를 지나가는 빛 (시안 5804:28662). 흰 화면 위라 바탕에서는 보이지 않는다. 부모는 `relative overflow-hidden` */
export function SkeletonShine() {
  return (
    <div className="pointer-events-none absolute inset-0 animate-skeleton-shine bg-linear-to-r from-transparent from-35% via-white/70 to-transparent to-65% motion-reduce:hidden" />
  );
}

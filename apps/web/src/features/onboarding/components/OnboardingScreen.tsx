'use client';

/**
 * 온보딩 소개 3장 — 시안 `ONBOARD-01`(5438:4972) · `ONBOARD-02`(5438:4817) · `ONBOARD-03`(5438:4850). PRD COMMON-08.
 * 세 장을 가로로 이어 두고 밀어서 넘긴다(스크롤 스냅). [건너뛰기] · 장 표시 · 아래 버튼은 제자리에 있고 글 · 그림만 움직인다.
 * 지금 장은 부모가 쥔다 — 밀거나 [다음]을 누르면 스크롤 자리로 알리고, 뒤로 가기로 부모가 바꾸면 스크롤을 맞춘다.
 * 위 안전 영역은 셸이 비운다(결정 기록 0019). 시안(852)보다 낮은 화면에서는 글과 그림 사이가 줄고, 그다음 그림 아래가 잘린다.
 */
import Image, { type StaticImageData } from 'next/image';
import { type ReactNode, type UIEvent, useEffect, useRef } from 'react';

import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import ask from '@/features/onboarding/assets/ask.png';
import collect from '@/features/onboarding/assets/collect.png';
import save from '@/features/onboarding/assets/save.png';
import { cn } from '@/lib/cn';

interface OnboardingPage {
  id: string;
  title: ReactNode;
  description: ReactNode;
  image: StaticImageData;
}

const PAGES: OnboardingPage[] = [
  {
    id: 'collect',
    title: (
      <>
        여기저기 흩어진 정보,
        <br />
        이제 <span className="text-primary-500">한곳에서</span> 만나요
      </>
    ),
    description: (
      <>
        잊고 있던 정보까지 다시 발견하고,
        <br />
        필요한 순간 쏙 꺼내보세요.
      </>
    ),
    image: collect,
  },
  {
    id: 'save',
    title: (
      <>
        마음에 들면
        <br />
        <span className="text-primary-500">일단 담아요</span>
      </>
    ),
    description: (
      <>
        복잡한 정리는 CheckOut에 맡겨요.
        <br />
        내용을 요약하고 알맞게 분류해 드려요.
      </>
    ),
    image: save,
  },
  {
    id: 'ask',
    title: (
      <>
        어디에 뒀더라?
        <br />
        <span className="text-primary-500">물어보면 찾아드려요</span>
      </>
    ),
    description: (
      <>
        어디에 저장했는지 기억나지 않아도 괜찮아요.
        <br />
        담아둔 정보에서 찾아 답해 드려요.
      </>
    ),
    image: ask,
  },
];

/** 스크롤 자리로 본 지금 장 */
function toStep(scroller: HTMLElement) {
  return Math.round(scroller.scrollLeft / scroller.clientWidth);
}

interface OnboardingScreenProps {
  /** 지금 장 — 0 부터 */
  step: number;
  onStepChange: (step: number) => void;
  /** [건너뛰기] · [시작하기] */
  onFinish: () => void;
}

export function OnboardingScreen({
  step,
  onStepChange,
  onFinish,
}: OnboardingScreenProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const isLast = step === PAGES.length - 1;

  // 뒤로 가기로 장이 바뀌면 스크롤을 맞춘다. 밀어서 바뀐 것이면 이미 그 자리라 하지 않는다
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null || toStep(scroller) === step) return;
    // 부드럽게 옮기면 지나는 동안의 스크롤이 앞 장으로 되돌린다
    scroller.scrollTo({
      left: step * scroller.clientWidth,
      behavior: 'instant',
    });
  }, [step]);

  const handleScroll = ({ currentTarget }: UIEvent<HTMLDivElement>) => {
    const next = toStep(currentTarget);
    if (next !== step) onStepChange(next);
  };

  const handleNext = () => {
    const scroller = scrollerRef.current;
    if (isLast || scroller === null) {
      onFinish();
      return;
    }
    scroller.scrollTo({ left: (step + 1) * scroller.clientWidth });
  };

  return (
    // 2장부터 뒤로 가기 칸을 쥐고 있다고 표시한다 — 없으면 3장에서 뒤로 갈 때 1장까지 간다(`useModalHistory`)
    <main
      data-modal-history={step > 0 ? '' : undefined}
      className="flex h-dvh flex-col bg-white"
    >
      <div className="flex h-dimension-40 shrink-0 items-center justify-end px-12">
        {!isLast && (
          <button
            type="button"
            onClick={onFinish}
            className="rounded-8 px-12 py-8 typo-body-2-normal-medium text-gray-500 focus-visible:outline-2 focus-visible:outline-gray-900"
          >
            건너뛰기
          </button>
        )}
      </div>

      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="flex min-h-0 flex-1 snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overflow-y-hidden overscroll-x-contain motion-safe:scroll-smooth"
      >
        {PAGES.map(({ id, title, description, image }, index) => (
          <section
            key={id}
            inert={index !== step}
            className="flex w-full shrink-0 snap-start snap-always flex-col justify-between gap-24 pt-32"
          >
            <div className="flex shrink-0 flex-col gap-12 px-24">
              <h1 className="typo-title-2-bold text-gray-900">{title}</h1>
              <p className="typo-body-1-normal-regular text-gray-500">
                {description}
              </p>
            </div>
            {/* ⚠️ C-56 예외: 그림 칸 높이 300 은 토큰이 없다 */}
            <div className="mx-20 h-[300px] min-h-0 shrink overflow-hidden rounded-16">
              <Image
                src={image}
                alt=""
                width={353}
                height={300}
                // 없으면 2배 크기까지만 받아 3배 화면에서 흐리다
                sizes="(max-width: 448px) calc(100vw - 40px), 408px"
                priority={index === 0}
                className="size-full object-cover object-top"
              />
            </div>
          </section>
        ))}
      </div>

      <div
        role="img"
        aria-label={`${PAGES.length}장 중 ${step + 1}장`}
        // ⚠️ C-56 예외: 아래 버튼까지 36 은 토큰이 없다
        className="flex shrink-0 justify-center gap-6 pt-40 pb-[36px]"
      >
        {PAGES.map(({ id }, index) => (
          <span
            key={id}
            className={cn(
              'h-6 rounded-full',
              index === step
                ? 'w-dimension-18 bg-primary-500'
                : 'w-6 bg-gray-150',
            )}
          />
        ))}
      </div>

      <Cta safeArea className="shrink-0">
        <Button onClick={handleNext}>{isLast ? '시작하기' : '다음'}</Button>
      </Cta>
    </main>
  );
}

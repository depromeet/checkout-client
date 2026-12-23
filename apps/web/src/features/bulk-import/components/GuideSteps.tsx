'use client';

/**
 * 내보내기 가이드의 단계(제목 · 설명 · 그림 · 점)와 아래 버튼 — 카카오톡 · 노션이 내용만 바꿔 쓴다(#378).
 * 단계는 옆으로 밀거나 점을 눌러 넘긴다. [카카오톡 열기] · [파일 올리기]는 모든 단계에 있어 넘기는 버튼이 따로 없다.
 * 안 보이는 단계는 `inert` 로 화면 낭독기와 Tab 에서 뺀다. 넘기면 몇 번째 단계인지 읽어 준다.
 * 파일 올리기 화면이 아직 없어 [파일 올리기]는 눌러도 옮기지 않는다 — 화면이 생기면 여기서 잇는다.
 */
import Image from 'next/image';
import { type PointerEvent, useRef, useState } from 'react';

import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import { PageIndicator } from '@/components/page-indicator/PageIndicator';
import type { Guide } from '@/features/bulk-import/guides';
import { stepAfterSwipe } from '@/features/bulk-import/utils';
import { cn } from '@/lib/cn';

/** 시안 그림 크기 — 화면 폭에 맞춰 같은 비율로 늘고 준다 */
const IMAGE_SIZE = { width: 353, height: 320 };

/** 카카오톡 앱을 여는 주소 — 앱 웹뷰에서는 셸이 웹 주소가 아닌 것을 OS 에 넘긴다 */
const KAKAO_TALK_URL = 'kakaotalk://launch';

/** 시안 간격(설명 ↔ 그림 · 그림 ↔ 점)이 화면마다 다르다 */
type GuideSpacing = 'wide' | 'default' | 'compact';

const IMAGE_CLASS: Record<GuideSpacing, string> = {
  wide: 'mt-40',
  default: 'mt-40',
  compact: 'mt-24',
};

const INDICATOR_CLASS: Record<GuideSpacing, string> = {
  wide: 'mt-40',
  default: 'mt-20',
  compact: 'mt-20',
};

interface GuideStepsProps {
  guide: Guide;
  /** wide = 카카오톡(40 · 40) · default = 노션(40 · 20) · compact = 기기를 고르는 줄이 있을 때(24 · 20) */
  spacing?: GuideSpacing;
}

export function GuideSteps({ guide, spacing = 'default' }: GuideStepsProps) {
  const { steps, action } = guide;
  const [index, setIndex] = useState(0);
  const pointerStartX = useRef<number | null>(null);
  const hasNext = action === 'nextThenUpload' && index < steps.length - 1;

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = event.clientX;
    // 화면 밖에서 떼도 받게 붙잡는다
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const distance = event.clientX - pointerStartX.current;
    pointerStartX.current = null;
    setIndex(stepAfterSwipe({ index, count: steps.length, distance }));
  };
  // 위아래 스크롤로 바뀌면 브라우저가 취소를 보낸다
  const handlePointerCancel = () => {
    pointerStartX.current = null;
  };

  return (
    <>
      <div className="flex-1 pb-20">
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          className="touch-pan-y overflow-hidden select-none"
        >
          <ol
            className="flex transition-transform duration-300 motion-reduce:transition-none"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {steps.map((step, stepIndex) => (
              <li
                key={step.title}
                inert={stepIndex !== index}
                className="w-full shrink-0 px-20"
              >
                <h2 className="typo-heading-1-bold text-gray-900">
                  {step.title}
                </h2>
                <p className="mt-12 typo-body-1-normal-regular whitespace-pre-line text-gray-500">
                  {step.description}
                </p>
                {/* 설명과 같은 내용을 보여 주는 그림이라 읽지 않는다. 넘길 때 비어 보이지 않게 모두 미리 받는다 */}
                <Image
                  {...IMAGE_SIZE}
                  src={step.image}
                  alt=""
                  loading="eager"
                  draggable={false}
                  className={cn('h-auto w-full', IMAGE_CLASS[spacing])}
                />
              </li>
            ))}
          </ol>
        </div>
        <div
          role="group"
          aria-label="단계"
          className={cn('flex justify-center gap-6', INDICATOR_CLASS[spacing])}
        >
          {steps.map((step, stepIndex) => (
            <PageIndicator
              key={step.title}
              aria-label={`${stepIndex + 1}단계`}
              aria-current={stepIndex === index ? 'step' : undefined}
              onClick={() => setIndex(stepIndex)}
            />
          ))}
        </div>
        <p aria-live="polite" className="sr-only">
          {`${steps.length}단계 중 ${index + 1}단계, ${steps[index].title}`}
        </p>
      </div>
      <Cta safeArea className="sticky bottom-0">
        {action === 'openKakaoTalk' && (
          <Button onClick={() => window.location.assign(KAKAO_TALK_URL)}>
            카카오톡 열기
          </Button>
        )}
        {action !== 'openKakaoTalk' && (
          <Button onClick={hasNext ? () => setIndex(index + 1) : undefined}>
            {hasNext ? '다음' : '파일 올리기'}
          </Button>
        )}
      </Cta>
    </>
  );
}

'use client';

/**
 * 내보내기 가이드의 단계(제목 · 설명 · 그림 · 점)와 아래 버튼 — 카카오톡 · 브라우저 북마크 · 노션이 내용만 바꿔 쓴다(#378).
 * 단계는 옆으로 밀거나 점을 눌러 넘긴다. 마우스로는 그림의 왼쪽 절반(이전) · 오른쪽 절반(다음)을 눌러도 넘긴다 —
 * 손가락으로는 화면을 만지다 넘어갈 수 있어 두지 않는다. [카카오톡 열기] · [파일 올리기]는 모든 단계에 있어 넘기는 버튼이 따로 없다.
 * 단계가 하나면 넘길 것이 없어 점과 단계 안내를 두지 않는다.
 * 안 보이는 단계는 `inert` 로 화면 낭독기와 Tab 에서 뺀다. 넘기면 몇 번째 단계인지 읽어 준다.
 * [파일 올리기]로 파일을 고르면 링크 찾기 화면으로 바꿔 끼운다 — 나가면 가이드가 아니라 컬렉션으로 돌아간다.
 */
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { type PointerEvent, useRef, useState } from 'react';

import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import { PageIndicator } from '@/components/page-indicator/PageIndicator';
import { ExportFileButton } from '@/features/bulk-import/components/ExportFileButton';
import type { ExportSource } from '@/features/bulk-import/export-file';
import type { Guide } from '@/features/bulk-import/guides';
import {
  DRAG_START_DISTANCE,
  stepAfterSwipe,
} from '@/features/bulk-import/utils';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/lib/routes';

/** 시안 그림 크기 — 좁은 화면에서는 같은 비율로 줄고, 넓은 화면에서는 이보다 커지지 않는다(PC 에서 그림이 버튼에 덜 가리게) */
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
  /** 올리는 파일을 가져온 곳 */
  source: ExportSource;
  /** wide = 앱 · PC 의 카카오톡(40 · 40) · default = 휴대폰 웹의 카카오톡 · 브라우저 북마크 · 노션(40 · 20) · compact = 카카오톡에 기기를 고르는 줄이 있을 때(24 · 20) */
  spacing?: GuideSpacing;
}

export function GuideSteps({
  guide,
  source,
  spacing = 'default',
}: GuideStepsProps) {
  const router = useRouter();
  const { steps, action } = guide;
  const [index, setIndex] = useState(0);
  const pointerStartX = useRef<number | null>(null);
  const isDragged = useRef(false);
  const isLast = index === steps.length - 1;
  const hasNext = action === 'nextThenUpload' && !isLast;
  const opensKakaoTalk =
    action === 'openKakaoTalk' ||
    (action === 'openKakaoTalkThenUpload' && !isLast);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = event.clientX;
    isDragged.current = false;
  };
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null || isDragged.current) return;
    const distance = event.clientX - pointerStartX.current;
    if (Math.abs(distance) < DRAG_START_DISTANCE) return;
    isDragged.current = true;
    // 화면 밖에서 떼도 받게 붙잡는다. 누르자마자 붙잡으면 그림의 버튼이 클릭을 받지 못한다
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
  // 끌고 나서 뗀 자리가 버튼이면 클릭도 올 수 있어 거른다
  const handleImageClick = (nextIndex: number) => {
    if (!isDragged.current) setIndex(nextIndex);
    isDragged.current = false;
  };

  return (
    <>
      <div className="flex-1 pb-20">
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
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
                <div className={cn('relative', IMAGE_CLASS[spacing])}>
                  {/* 설명과 같은 내용을 보여 주는 그림이라 읽지 않는다. 넘길 때 비어 보이지 않게 모두 미리 받는다 */}
                  <Image
                    {...IMAGE_SIZE}
                    src={step.image}
                    alt=""
                    loading="eager"
                    draggable={false}
                    className="mx-auto h-auto max-w-full"
                  />
                  {/* 마우스가 있는 기기에만 둔다. 키보드로는 점을 쓰면 돼 Tab 에서 뺀다 */}
                  {stepIndex === index && index > 0 && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="이전 단계"
                      onClick={() => handleImageClick(index - 1)}
                      className="absolute inset-y-0 left-0 hidden w-1/2 cursor-pointer pointer-fine:block"
                    />
                  )}
                  {stepIndex === index && index < steps.length - 1 && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="다음 단계"
                      onClick={() => handleImageClick(index + 1)}
                      className="absolute inset-y-0 right-0 hidden w-1/2 cursor-pointer pointer-fine:block"
                    />
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
        {steps.length > 1 && (
          <>
            <div
              role="group"
              aria-label="단계"
              className={cn(
                'flex justify-center gap-6',
                INDICATOR_CLASS[spacing],
              )}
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
          </>
        )}
      </div>
      <Cta safeArea className="sticky bottom-0">
        {opensKakaoTalk && (
          <Button onClick={() => window.location.assign(KAKAO_TALK_URL)}>
            카카오톡 열기
          </Button>
        )}
        {!opensKakaoTalk && hasNext && (
          <Button onClick={() => setIndex(index + 1)}>다음</Button>
        )}
        {!opensKakaoTalk && !hasNext && (
          <ExportFileButton
            source={source}
            onPicked={() => router.replace(ROUTES.bulkImport)}
          >
            파일 올리기
          </ExportFileButton>
        )}
      </Cta>
    </>
  );
}

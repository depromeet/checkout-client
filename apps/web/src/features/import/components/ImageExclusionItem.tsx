/**
 * 제외 화면의 이미지 한 칸 — 어디를 눌러도 제외 표시가 바뀐다.
 * 담을 이미지는 흐린 썸네일(30%)과 강조색 체크, 제외한 이미지는 원래 썸네일과 빈 원이다(시안 5422:16097 · 5422:16417).
 * 읽거나 변환하는 동안은 로딩 표시(`ImagePickerSlot` 과 같다), 끝내 보여 줄 수 없으면 공용 자리 표시(`ImageBox` 와 같다)를 두고, 그동안에도 고를 수 있다.
 * 공용 `ImageBox` 는 기기 안의 이미지 주소(`blob:`)를 막아(C-53) 여기서 직접 그린다 — 우리가 만든 주소라 안전하다.
 */
import Image from 'next/image';

import { ImageIcon } from '@/components/icons/ImageIcon';
import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';
import type { ImagePreview } from '@/features/import/useOverLimitImages';
import { cn } from '@/lib/cn';

interface ImageExclusionItemProps {
  preview: ImagePreview;
  /** 브라우저가 그리지 못했을 때 */
  onPreviewError: () => void;
  /** 고른 순서 — 1부터 */
  order: number;
  excluded: boolean;
  onToggle: () => void;
}

export function ImageExclusionItem({
  preview,
  onPreviewError,
  order,
  excluded,
  onToggle,
}: ImageExclusionItemProps) {
  return (
    <button
      type="button"
      aria-label={`${order}번째 이미지 제외`}
      aria-pressed={excluded}
      onClick={onToggle}
      className={cn(
        'relative flex aspect-square items-center justify-center overflow-hidden rounded-12 border border-gray-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900',
        preview.kind !== 'shown' && 'bg-gray-50',
      )}
    >
      {preview.kind === 'loading' && <LoadingIndicator size={24} />}
      {preview.kind === 'failed' && (
        <ImageIcon className="size-dimension-24 text-gray-300" />
      )}
      {preview.kind === 'shown' && (
        <Image
          src={preview.url}
          alt=""
          fill
          sizes="33vw"
          unoptimized
          onError={onPreviewError}
          className={cn('object-cover', !excluded && 'opacity-30')}
        />
      )}
      {/* ⚠️ C-56 예외: 표시 22 와 테두리를 뺀 자리 5 는 토큰에 없다(시안 값) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 22 22"
        fill="none"
        strokeWidth={2}
        className="absolute top-[5px] right-[5px] size-[22px] stroke-white"
      >
        <circle
          cx={11}
          cy={11}
          r={11}
          stroke="none"
          className={excluded ? 'fill-gray-700/25' : 'fill-primary-500'}
        />
        {excluded ? (
          <circle cx={11} cy={11} r={8.42857} />
        ) : (
          <path
            d="M6 11L9.5 14.5L16 8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </button>
  );
}

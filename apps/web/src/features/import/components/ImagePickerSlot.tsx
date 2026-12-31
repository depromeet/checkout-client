/**
 * 고른 이미지 칸 — 시안 `Image Picker Slot`. Action=Add 는 점선 칸의 +, Action=Remove 는 이미지와 오른쪽 위 X.
 * 이미지를 준비하는 동안은 이미지 자리에 로딩 표시를 두고, X 로 그만둘 수 있다.
 * 공용 `ImageBox` 는 기기 안의 이미지 주소(`blob:`)를 막아(C-53) 여기서 직접 그린다 — 우리가 만든 주소라 안전하다.
 */
import Image from 'next/image';

import { PlusIcon } from '@/components/icons/PlusIcon';
import { XIcon } from '@/components/icons/XIcon';
import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';

interface ImagePickerSlotProps {
  /** 고른 이미지의 주소. 없으면 null — 고르기 버튼을 보인다 */
  src: string | null;
  /** 고른 이미지를 준비하는 중인지 — 아직 보여 줄 이미지가 없다 */
  isPreparing: boolean;
  onPick: () => void;
  onRemove: () => void;
  disabled: boolean;
}

export function ImagePickerSlot({
  src,
  isPreparing,
  onPick,
  onRemove,
  disabled,
}: ImagePickerSlotProps) {
  if (src === null && !isPreparing)
    return (
      <button
        type="button"
        aria-label="이미지 고르기"
        onClick={onPick}
        disabled={disabled}
        // ⚠️ C-56 예외: 칸 160 은 크기 토큰에 없다(시안 값)
        className="mt-6 flex size-[160px] items-center justify-center rounded-12 border border-dashed border-gray-300 bg-gray-50 text-gray-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
      >
        <PlusIcon className="size-dimension-24" />
      </button>
    );

  return (
    // ⚠️ C-56 예외: X 가 이미지 밖으로 나온 칸 167×168 과 이미지 160 은 크기 토큰에 없다(시안 값)
    <div className="relative h-[168px] w-[167px]">
      <div className="absolute bottom-0 left-0 size-[160px] overflow-hidden rounded-12 bg-gray-50">
        {src === null ? (
          <div
            role="status"
            className="flex size-full items-center justify-center"
          >
            <LoadingIndicator size={24} />
            <span className="sr-only">불러오는 중</span>
          </div>
        ) : (
          <Image
            src={src}
            alt="고른 이미지"
            fill
            sizes="160px"
            unoptimized
            className="object-cover"
          />
        )}
      </div>
      <button
        type="button"
        aria-label="이미지 빼기"
        onClick={onRemove}
        disabled={disabled}
        className="absolute top-0 right-0 flex size-dimension-28 items-center justify-center rounded-full bg-gray-950/60 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
      >
        <XIcon className="size-dimension-20" />
      </button>
    </div>
  );
}

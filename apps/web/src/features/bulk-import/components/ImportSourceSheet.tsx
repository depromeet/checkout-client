'use client';

/**
 * 가져올 곳 고르기 시트 — 시안 `IMPORT-08 · 가져올 곳 바텀시트 · 기본`(4953:25295).
 * 휴대폰에서는 브라우저 북마크를 끄고 줄 아래에 PC만 된다고 알린다. PC 시안은 없어 다른 줄과 같은 모양으로 켜고 안내를 뺀다.
 * 시안의 '남은 개수'는 일주일 한도가 정해지지 않아 그리지 않는다(#379).
 * 고른 다음 화면(가이드 #378)은 아직 없어 눌러도 옮기지 않는다 — 화면이 생기면 여기서 잇는다.
 */
import Image, { type StaticImageData } from 'next/image';
import { useId } from 'react';

import browserBookmark from '@/assets/bulk-import/browser-bookmark.png';
import kakaotalk from '@/assets/bulk-import/kakaotalk.png';
import notion from '@/assets/bulk-import/notion.png';
import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { InfoIcon } from '@/components/icons/InfoIcon';
import { cn } from '@/lib/cn';

interface ImportSource {
  label: string;
  icon: StaticImageData;
  /** 시안 아이콘 크기 — 카카오톡만 24, 나머지 20 */
  iconClass: string;
  pcOnly: boolean;
}

const SOURCES: ImportSource[] = [
  {
    label: '카카오톡에서 가져오기',
    icon: kakaotalk,
    iconClass: 'size-dimension-24 object-cover',
    pcOnly: false,
  },
  {
    label: '노션에서 가져오기',
    icon: notion,
    iconClass: 'size-dimension-20 object-contain',
    pcOnly: false,
  },
  {
    label: '브라우저 북마크에서 가져오기',
    icon: browserBookmark,
    iconClass: 'size-dimension-20 object-cover',
    pcOnly: true,
  },
];

const TITLE = '어디서 가져올까요?';

interface ImportSourceSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 휴대폰 · 태블릿인가 — PC 에서만 되는 곳을 끈다 */
  isMobile: boolean;
}

export function ImportSourceSheet({
  open,
  onOpenChange,
  isMobile,
}: ImportSourceSheetProps) {
  const captionId = useId();

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      handle
      aria-label={TITLE}
      closeOnBackdropClick
    >
      {/* 공용 시트 콘텐츠 자리의 위 8 을 걷어 시안 헤더(높이 56)가 손잡이 바로 아래에 붙게 한다 */}
      <h2 className="-mt-8 flex h-56 items-center typo-heading-2-bold text-gray-850">
        {TITLE}
      </h2>
      <ul className="flex flex-col gap-8">
        {SOURCES.map(({ label, icon, iconClass, pcOnly }) => {
          const disabled = pcOnly && isMobile;
          return (
            <li key={label}>
              <button
                type="button"
                disabled={disabled}
                aria-describedby={disabled ? captionId : undefined}
                className="flex w-full items-center gap-12 rounded-12 border border-gray-100 p-16 text-left typo-body-1-normal-bold text-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 enabled:active:bg-gray-0 disabled:bg-gray-0 disabled:text-gray-200"
              >
                <Image
                  src={icon}
                  alt=""
                  width={24}
                  height={24}
                  className={cn(
                    'shrink-0',
                    iconClass,
                    disabled && 'opacity-35',
                  )}
                />
                <span className="flex-1">{label}</span>
                {!disabled && (
                  <CaretRightIcon className="size-dimension-16 shrink-0 text-gray-400" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {isMobile && (
        <p
          id={captionId}
          className="flex items-center gap-4 px-4 pt-8 typo-label-2-medium text-gray-400"
        >
          <InfoIcon fill className="size-dimension-14 shrink-0" />
          브라우저 북마크에서 가져오기는 PC만 지원해요.
        </p>
      )}
      <div aria-hidden="true" className="h-12" />
    </BottomSheet>
  );
}

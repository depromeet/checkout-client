/**
 * 진행 상황 배너의 폴더 그림 48 — 시안 `그래픽 · 진행 상황 배너 48`(6903:15682) · `모션 · 진행 상황 배너`(6899:14802).
 * 담는 중: 열린 폴더에 카드가 1초마다 한 장씩 떨어진다. 링크는 글 카드, 이미지는 사진 카드다.
 * 멈춤: 담는 중의 그림을 움직이지 않고 둔다 — 시안에 그림이 없는 상태라 동작 줄이기의 그림을 같이 쓴다.
 * 완료 · 실패: 열린 폴더가 닫히고 체크 · 느낌표가 그려진다. 그릴 때 한 번만 움직인다.
 * 그림을 파일로 두지 않고 시안의 경로를 그대로 그린다 — 파일이면 끝나는 순간에 받기 시작해, 0.4초짜리 움직임이 끝난 뒤에 폴더가 뜬다.
 * 동작 줄이기면 시안 '완성본'의 멈춘 그림이 된다.
 * ⚠️ C-56 예외: 눌리는 기준점(앞면의 가운데)은 시안 그림 값이라 토큰에 없다.
 */
import type { ReactNode } from 'react';

import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import { cn } from '@/lib/cn';

/** `paused` 는 끝나지 않았지만 멈춘 것 — 외부 AI 전송 동의를 철회한 동안(COMMON-03)이거나, 뺄 이미지를 고르기를 기다리는 동안(IMPORT-09)이다 */
export type BannerStatus = 'saving' | 'paused' | 'done' | 'failed';

interface ImportBatchBannerArtProps {
  status: BannerStatus;
  type: ImportBatch['type'];
}

// 조각마다 따로 움직여 48 칸에 겹친다. 떨어지는 카드는 칸 위로 나온다
const LAYER_CLASS = 'absolute inset-0 size-full overflow-visible fill-none';

const FOLDER_BACK = (
  <path
    transform="translate(6 9.5)"
    className="fill-primary-400"
    d="M0 3.5C0 2.57174 0.368749 1.6815 1.02513 1.02513C1.6815 0.368749 2.57174 0 3.5 0H12.1C13.2 0 14 0.4 14.8 1.2L17.1 3.5H32.5C33.4283 3.5 34.3185 3.86875 34.9749 4.52513C35.6312 5.1815 36 6.07174 36 7V28H0V3.5Z"
  />
);

const FOLDER_FRONT = (
  <path
    transform="translate(3.072 17)"
    className="fill-primary-500"
    d="M0.0279088 5.3C-0.0280251 4.87926 0.00029964 4.4516 0.111233 4.04192C0.222167 3.63224 0.413494 3.24871 0.674073 2.91368C0.934653 2.57865 1.25928 2.29881 1.62905 2.09044C1.99882 1.88208 2.40635 1.74935 2.82791 1.7L15.8279 0L20.6279 3.1L37.8279 0.700001C38.3162 0.633962 38.8132 0.681581 39.28 0.839146C39.7469 0.996711 40.1711 1.25996 40.5195 1.60839C40.8679 1.95681 41.1312 2.381 41.2888 2.84787C41.4463 3.31474 41.4939 3.8117 41.4279 4.3L38.9279 19.8C38.7861 20.5677 38.3767 21.2602 37.7725 21.7545C37.1683 22.2489 36.4085 22.513 35.6279 22.5H5.92791C5.13281 22.5092 4.36113 22.2309 3.75482 21.7165C3.14851 21.2021 2.74833 20.486 2.62791 19.7L0.0279088 5.3Z"
  />
);

const CARD: Record<ImportBatch['type'], ReactNode> = {
  LINK: (
    <g transform="translate(16.5 0.5)">
      <path
        className="fill-gray-900"
        d="M12.5 0H2.5C1.11929 0 0 1.11929 0 2.5V16.5C0 17.8807 1.11929 19 2.5 19H12.5C13.8807 19 15 17.8807 15 16.5V2.5C15 1.11929 13.8807 0 12.5 0Z"
      />
      <path
        className="stroke-white"
        strokeWidth="2"
        strokeLinecap="round"
        d="M3.5 5.5H11.5M3.5 9.5H8.5"
      />
    </g>
  ),
  IMAGE: (
    <g transform="translate(16 3)">
      <path
        className="fill-secondary-400"
        d="M13.5 0H2.5C1.11929 0 0 1.11929 0 2.5V13.5C0 14.8807 1.11929 16 2.5 16H13.5C14.8807 16 16 14.8807 16 13.5V2.5C16 1.11929 14.8807 0 13.5 0Z"
      />
      <path
        className="fill-white"
        d="M4.6 6.4C5.59411 6.4 6.4 5.59411 6.4 4.6C6.4 3.60589 5.59411 2.8 4.6 2.8C3.60589 2.8 2.8 3.60589 2.8 4.6C2.8 5.59411 3.60589 6.4 4.6 6.4Z"
      />
      <path
        className="fill-white"
        d="M2.3 13.5L6.3 8.7L9 11.5L10.6 9.8L13.7 13.5H2.3Z"
      />
    </g>
  ),
};

const FINISHED = {
  done: {
    folderClass: 'fill-primary-500',
    markClass: 'animate-banner-check',
    mark: 'M17.3 26.7L22.1 31.4L31.2 21.8',
  },
  failed: {
    folderClass: 'fill-gray-500',
    markClass: 'animate-banner-exclamation',
    mark: 'M24 20.3V27.5M24 32.7V32.71',
  },
};

export function ImportBatchBannerArt({
  status,
  type,
}: ImportBatchBannerArtProps) {
  const renderLayer = (className: string, children: ReactNode) => (
    <svg
      viewBox="0 0 48 48"
      className={cn(LAYER_CLASS, 'motion-reduce:animate-none', className)}
    >
      {children}
    </svg>
  );
  const renderFinished = ({
    folderClass,
    markClass,
    mark,
  }: (typeof FINISHED)['done']) => (
    <>
      {renderLayer(
        'animate-banner-open-out opacity-0',
        <>
          {FOLDER_BACK}
          {FOLDER_FRONT}
        </>,
      )}
      {renderLayer(
        'animate-banner-close',
        <path
          className={folderClass}
          d="M4 11.5C4 10.4391 4.42143 9.42172 5.17157 8.67157C5.92172 7.92143 6.93913 7.5 8 7.5H16.8C18 7.5 19 7.9 19.8 8.7L23.1 12H40C41.0609 12 42.0783 12.4214 42.8284 13.1716C43.5786 13.9217 44 14.9391 44 16V36.5C44 37.5609 43.5786 38.5783 42.8284 39.3284C42.0783 40.0786 41.0609 40.5 40 40.5H8C6.93913 40.5 5.92172 40.0786 5.17157 39.3284C4.42143 38.5783 4 37.5609 4 36.5V11.5Z"
        />,
      )}
      {renderLayer(
        markClass,
        <path
          className="stroke-white"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          d={mark}
        />,
      )}
    </>
  );

  const isMoving = status === 'saving';

  return (
    <span aria-hidden="true" className="relative size-dimension-48 shrink-0">
      {status === 'saving' || status === 'paused' ? (
        <>
          {renderLayer('', FOLDER_BACK)}
          {renderLayer(cn(isMoving && 'animate-banner-card'), CARD[type])}
          {renderLayer(
            cn(isMoving && 'origin-[23.8px_28.25px] animate-banner-press'),
            FOLDER_FRONT,
          )}
        </>
      ) : (
        renderFinished(FINISHED[status])
      )}
    </span>
  );
}

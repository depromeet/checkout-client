'use client';

/**
 * 이번 주 저장 한도 — 시안 `COMMON-04 · 마이페이지 · 이번 주 저장 한도`(2878:9343 · 모두 0개 6056:33379).
 * 한도(I-4)의 `saveByType` 으로 링크와 이미지를 따로 그린다. 서버가 아직 주지 않으면(null) 카드를 그리지 않는다.
 * 실패해도 프로필과 메뉴는 그대로 써야 해서 경계 없이 `useQuery` 로 읽는다(C-17 예외) — 받기 전 · 실패에는 카드만 없다(시안 노트 6056:33425).
 * 카드 안쪽 20 · 모서리 12 · 제목 줄과 목록 사이 12 · 줄 사이 4.
 */
import { useQuery } from '@tanstack/react-query';

import { ImageIcon } from '@/components/icons/ImageIcon';
import { LinkSimpleIcon } from '@/components/icons/LinkSimpleIcon';
import { SaveLimitRow } from '@/features/mypage/components/SaveLimitRow';
import { itemQueries } from '@/lib/query/item-queries';

export function SaveLimitCard() {
  const { data: limits } = useQuery(itemQueries.limits());

  if (limits === undefined) return null;
  const { saveByType } = limits;
  if (saveByType === undefined || saveByType === null) return null;

  return (
    <section
      aria-labelledby="save-limit-title"
      className="flex flex-col gap-12 rounded-12 bg-white p-20"
    >
      <div className="flex items-center gap-4">
        <h2
          id="save-limit-title"
          className="flex-1 typo-body-1-normal-medium text-gray-900"
        >
          이번 주 저장 한도
        </h2>
        <p className="typo-label-2-regular text-gray-400">
          월요일에 다시 채워져요
        </p>
      </div>
      <ul className="flex flex-col gap-4">
        <SaveLimitRow
          icon={LinkSimpleIcon}
          label="링크"
          limit={saveByType.link}
        />
        <SaveLimitRow
          icon={ImageIcon}
          label="이미지"
          limit={saveByType.image}
        />
      </ul>
    </section>
  );
}

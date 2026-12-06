import {
  type ItemDetail,
  getItemSchema,
} from '@/features/collection/api/get-item.schema';
import { buildFromSchema } from '@/test-utils/schema-data';

// 테스트용 컬렉션 응답 데이터 — 응답 스키마를 통과시켜 만든다 (C-45)

export function buildItemDetail(overrides: Partial<ItemDetail> = {}) {
  return buildFromSchema(
    getItemSchema,
    {
      itemId: 1,
      title: '주말 브런치 맛집 정리',
      thumbnailUrl: 'https://example.com/thumb.png',
      platform: 'YOUTUBE',
      platformName: '유튜브',
      savedAt: '2026-12-12T03:00:00Z',
      originalUrl: 'https://www.youtube.com/watch?v=abc123',
      confirmed: false,
      bookmarked: false,
      memo: null,
      category: { code: 'PLACE', name: '맛집·장소' },
      processStatus: 'DONE',
      failReason: null,
      retry: 'HIDDEN',
      linkOnly: false,
      reclassify: 'HIDDEN',
      reclassifyResult: null,
    },
    overrides,
  );
}

/** 저장한 시각이 1분씩 앞선 저장물 `count` 개. id 1 이 가장 최근이다 */
export function buildItemDetails(
  count: number,
  overrides: Partial<ItemDetail> = {},
) {
  const latest = Date.parse('2026-12-12T03:00:00Z');
  return Array.from({ length: count }, (_, index) =>
    buildItemDetail({
      itemId: index + 1,
      savedAt: new Date(latest - index * 60_000).toISOString(),
      ...overrides,
    }),
  );
}

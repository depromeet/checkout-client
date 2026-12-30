import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClientProvider } from '@tanstack/react-query';
import type { z } from 'zod';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { CollectionDashboardContent } from '@/features/collection/components/CollectionDashboardContent';
import {
  getItemSummarySchema,
  type ItemSummary,
} from '@/lib/api/get-item-summary.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

// 시안 "01 · 컬렉션" 대시보드 프레임과 나란히 보려고 둔다 — 문구 · 개수는 시안 값
const NOW = Date.now();
// 한국 날짜로 어제 — 한국은 서머타임이 없어 하루를 빼면 된다
const YESTERDAY = new Date(NOW - 24 * 60 * 60 * 1000).toISOString();

const card = (
  input: Pick<
    z.input<typeof getItemSummarySchema>['recent'][number],
    'itemId' | 'cardType' | 'title' | 'platformName' | 'memo'
  >,
) => ({
  thumbnailUrl: null,
  platform: 'OTHER' as const,
  savedAt: YESTERDAY,
  confirmed: false,
  bookmarked: false,
  ...input,
});

const RECENT = [
  card({
    itemId: 4,
    cardType: 'A',
    title: '성수동 감성 카페 투어 코스 7곳 총정리 (주말 웨이팅 팁 포함)',
    platformName: 'Blog',
    memo: null,
  }),
  card({
    itemId: 3,
    cardType: 'C',
    title: null,
    platformName: 'Instagram',
    memo: '주말에 가볼 성수 베이커리 리스트랑 웨이팅 팁 정리',
  }),
  card({
    itemId: 2,
    cardType: 'B',
    title: '2026 UX 트렌드 리포트 핵심 요약',
    platformName: 'Brunch',
    memo: null,
  }),
  card({
    itemId: 1,
    cardType: 'A',
    title: '여름 원피스 코디 10가지',
    platformName: 'Youtube',
    memo: null,
  }),
];

interface DashboardStoryArgs {
  summary: ItemSummary;
}

const meta = {
  title: '컬렉션/대시보드',
  render: ({ summary }: DashboardStoryArgs) => {
    const { queryKey } = collectionQueries.summary();
    const client = makeQueryClient();
    client.setQueryDefaults(queryKey, { staleTime: Infinity });
    client.setQueryData(queryKey, summary, {
      updatedAt: NOW,
    });
    return (
      <QueryClientProvider client={client}>
        <CollectionAddMenuRequest>
          <CollectionAddMenu hideUnfinished={false}>
            <CollectionDashboardContent />
          </CollectionAddMenu>
        </CollectionAddMenuRequest>
      </QueryClientProvider>
    );
  },
  parameters: { layout: 'fullscreen' },
  args: {
    summary: getItemSummarySchema.parse({
      unconfirmed: {
        count: 12,
        lastSavedAt: YESTERDAY,
        thumbnailUrl: null,
      },
      total: { count: 48 },
      bookmarked: { count: 8 },
      recent: RECENT,
    }),
  },
} satisfies Meta<DashboardStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 "Collection (1)" — 진열 4칸이 모두 찬 상태 */
export const Default: Story = {};

/** 시안 "대시보드 — 저장물 2개" — 남는 2칸은 대체 그래픽 */
export const TwoItems: Story = {
  args: {
    summary: getItemSummarySchema.parse({
      unconfirmed: {
        count: 2,
        lastSavedAt: YESTERDAY,
        thumbnailUrl: null,
      },
      total: { count: 2 },
      bookmarked: { count: 0 },
      recent: RECENT.slice(0, 2),
    }),
  },
};

/**
 * 시안 "Collection Case별 Card" — 썸네일이 없는 A · 긴 제목 B · 메모 C · 메모 없는 C.
 * 썸네일 없는 A 는 불러오지 못한 A 와 같이 폴더 대체 그래픽이다
 */
export const CardCases: Story = {
  args: {
    summary: getItemSummarySchema.parse({
      unconfirmed: { count: 4, lastSavedAt: null, thumbnailUrl: null },
      total: { count: 4 },
      bookmarked: { count: 0 },
      recent: [
        card({
          itemId: 4,
          cardType: 'A',
          title: '여름 원피스 코디 10가지',
          platformName: '유튜브',
          memo: null,
        }),
        card({
          itemId: 3,
          cardType: 'B',
          title: '2026 UX 트렌드 리포트 핵심 요약 — 올해 꼭 알아야 할 7가지',
          platformName: '브런치',
          memo: null,
        }),
        card({
          itemId: 2,
          cardType: 'C',
          title: null,
          platformName: '인스타그램',
          memo: '주말에 가볼 성수 베이커리 리스트랑 웨이팅 팁 정리',
        }),
        card({
          itemId: 1,
          cardType: 'C',
          title: null,
          platformName: '인스타그램',
          memo: null,
        }),
      ],
    }),
  },
};

/** 시안 "대시보드 — 저장물 0개" — 4칸 모두 대체 그래픽. 아래 이동 버튼은 두지 않는다(#419) */
export const Empty: Story = {
  args: {
    summary: getItemSummarySchema.parse({
      unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
      total: { count: 0 },
      bookmarked: { count: 0 },
      recent: [],
    }),
  },
};

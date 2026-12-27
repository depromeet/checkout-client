import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClientProvider } from '@tanstack/react-query';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionListScreen } from '@/features/collection/components/CollectionListScreen';
import { itemCardSchema } from '@/lib/api/collection-item.schema';
import type { ItemCard } from '@/lib/api/collection-item.schema';
import { getItemsSchema, type ItemFilter } from '@/lib/api/get-items.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

const NOW = Date.now();
const DAY_MS = 24 * 60 * 60 * 1000;

// 한국 날짜로 N일 전 — 한국은 서머타임이 없어 하루씩 빼면 된다
function savedDaysAgo(days: number) {
  return new Date(NOW - days * DAY_MS).toISOString();
}

const ITEMS = [
  itemCardSchema.parse({
    itemId: 3,
    cardType: 'A',
    title: '성수동 감성 카페 투어 코스',
    thumbnailUrl: '/collection-thumbnail.svg',
    platform: 'BLOG',
    platformName: '블로그',
    savedAt: savedDaysAgo(0),
    memo: null,
    confirmed: false,
    bookmarked: true,
  }),
  itemCardSchema.parse({
    itemId: 2,
    cardType: 'B',
    title: '2026 UX 트렌드 리포트 핵심 요약',
    thumbnailUrl: null,
    platform: 'NOTION',
    platformName: '노션',
    savedAt: savedDaysAgo(1),
    memo: null,
    confirmed: true,
    bookmarked: true,
  }),
  itemCardSchema.parse({
    itemId: 1,
    cardType: 'C',
    title: null,
    thumbnailUrl: null,
    platform: 'OTHER',
    platformName: 'Instagram',
    savedAt: savedDaysAgo(4),
    memo: '주말에 가볼 성수 베이커리',
    confirmed: false,
    bookmarked: false,
  }),
];
interface CollectionListStoryArgs {
  filter: ItemFilter;
  count: number;
  items: ItemCard[];
}

const meta = {
  title: '컬렉션/저장물 목록',
  // 머리의 뒤로 가기가 useRouter 를 쓴다
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  render: ({ filter, count, items }: CollectionListStoryArgs) => {
    const { queryKey } = collectionQueries.list(filter);
    const client = makeQueryClient();
    client.setQueryDefaults(queryKey, { staleTime: Infinity });
    client.setQueryData(
      queryKey,
      {
        pages: [getItemsSchema.parse({ count, items, nextCursor: null })],
        pageParams: [null],
      },
      { updatedAt: NOW },
    );
    return (
      <QueryClientProvider client={client}>
        <main className="mx-auto min-h-dvh max-w-md">
          <CollectionListScreen filter={filter} />
        </main>
      </QueryClientProvider>
    );
  },
  args: { filter: 'ALL', count: 48, items: ITEMS },
} satisfies Meta<CollectionListStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {};

export const Unconfirmed: Story = {
  args: {
    filter: 'UNCONFIRMED',
    count: 12,
    items: ITEMS.filter((item) => !item.confirmed),
  },
};

export const Bookmarked: Story = {
  args: {
    filter: 'BOOKMARKED',
    count: ITEMS.filter((item) => item.bookmarked).length,
    items: ITEMS.filter((item) => item.bookmarked),
  },
};

export const EmptyUnconfirmed: Story = {
  args: { filter: 'UNCONFIRMED', count: 0, items: [] },
};

export const EmptyBookmarked: Story = {
  args: { filter: 'BOOKMARKED', count: 0, items: [] },
};

export const EmptyAll: Story = {
  args: { count: 0, items: [] },
};

export const CardCases: Story = {
  args: {
    count: 6,
    items: [
      itemCardSchema.parse({
        ...ITEMS[0],
        title: '성수동 감성 카페 투어 코스 7곳 총정리 (주말 웨이팅 팁 포함)',
      }),
      ITEMS[1],
      itemCardSchema.parse({
        ...ITEMS[2],
        memo: '주말에 가볼 성수 베이커리 리스트랑 웨이팅 팁 정리',
      }),
      itemCardSchema.parse({ ...ITEMS[2], itemId: 4, memo: null }),
      itemCardSchema.parse({
        ...ITEMS[2],
        itemId: 5,
        platformName: null,
        memo: null,
      }),
      itemCardSchema.parse({
        ...ITEMS[0],
        itemId: 6,
        platformName: 'very-long-platform-name.example',
        thumbnailUrl: null,
      }),
    ],
  },
};

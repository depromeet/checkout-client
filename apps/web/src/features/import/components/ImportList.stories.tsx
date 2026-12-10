import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClientProvider } from '@tanstack/react-query';
import { fn } from 'storybook/test';

import { ImportList } from '@/features/import/components/ImportList';
import { ImportLoadError } from '@/features/import/components/ImportLoadError';
import { importQueries } from '@/features/import/import-queries';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import {
  getImportItemsSchema,
  type ImportFilter,
} from '@/lib/api/get-import-items.schema';
import {
  type ImportCard,
  importCardSchema,
} from '@/lib/api/import-card.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

const NOW = Date.parse('2026-12-07T03:00:00Z');
const minutesAgo = (minutes: number) =>
  new Date(NOW - minutes * 60_000).toISOString();

// 상태 하나씩 — 정리 전 · 정리 중 · 실패(다시 정리 가능) · 원문 접근 제한 · 미분류(메모 필요)
const CARDS = [
  {
    itemId: 5,
    originalUrl: 'https://brunch.co.kr/@example/123',
    title: null,
    platform: 'OTHER',
    platformName: '브런치',
    chip: 'PENDING',
    failReason: null,
    retryable: false,
    memoNeeded: false,
    reclassifying: false,
    inCollection: false,
    requestedAt: minutesAgo(0),
    savedAt: minutesAgo(0),
  },
  {
    itemId: 4,
    originalUrl: 'https://www.youtube.com/watch?v=example',
    title: '작은 습관을 만드는 방법',
    platform: 'YOUTUBE',
    platformName: '유튜브',
    chip: 'PROCESSING',
    failReason: null,
    retryable: false,
    memoNeeded: false,
    reclassifying: false,
    inCollection: false,
    requestedAt: minutesAgo(3),
    savedAt: minutesAgo(3),
  },
  {
    itemId: 3,
    originalUrl: 'https://blog.naver.com/example/1',
    title: '성수동 감성 카페 투어 코스',
    platform: 'BLOG',
    platformName: '블로그',
    chip: 'FAILED',
    failReason: 'TEMPORARY',
    retryable: true,
    memoNeeded: false,
    reclassifying: false,
    inCollection: false,
    requestedAt: minutesAgo(12),
    savedAt: minutesAgo(12),
  },
  {
    itemId: 2,
    originalUrl: 'https://www.notion.so/example',
    title: null,
    platform: 'NOTION',
    platformName: '노션',
    chip: 'FAILED',
    failReason: 'ACCESS_DENIED',
    retryable: false,
    memoNeeded: false,
    reclassifying: false,
    inCollection: false,
    requestedAt: minutesAgo(40),
    savedAt: minutesAgo(40),
  },
  {
    itemId: 1,
    originalUrl: 'https://www.instagram.com/p/example',
    title: null,
    platform: 'OTHER',
    platformName: 'Instagram',
    chip: null,
    failReason: null,
    retryable: false,
    memoNeeded: true,
    reclassifying: false,
    // 정리가 끝난 미분류(칩 없음)는 컬렉션에 들어가 있다(스펙 I-2 `inCollection`)
    inCollection: true,
    requestedAt: minutesAgo(90),
    savedAt: minutesAgo(90),
  },
].map((card) => importCardSchema.parse(card));

// 동의한 회원 — 목록은 [다시 정리]를 누를 때 동의 상태를 본다
const ME = myInfoSchema.parse({
  memberId: 1,
  nickname: '현영',
  loginProvider: 'KAKAO',
  email: null,
  joinedAt: '2026-11-20T01:00:00Z',
  termsAgreementRequired: false,
  aiTransferAgreed: true,
});

interface ImportListStoryArgs {
  filter: ImportFilter;
  cards: ImportCard[];
}

// 조회는 캐시에 심어 그린다 — 서버를 부르지 않는다
const meta = {
  title: '가져오기/정리 상태 목록',
  parameters: { layout: 'fullscreen' },
  render: ({ filter, cards }: ImportListStoryArgs) => {
    const { queryKey } = importQueries.items(filter);
    const client = makeQueryClient();
    client.setQueryDefaults(queryKey, { staleTime: Infinity });
    client.setQueryDefaults(memberQueries.me().queryKey, {
      staleTime: Infinity,
    });
    client.setQueryData(memberQueries.me().queryKey, ME);
    client.setQueryData(
      queryKey,
      {
        pages: [
          getImportItemsSchema.parse({
            counts: { all: cards.length, unclassified: 0 },
            items: cards,
            nextCursor: null,
          }),
        ],
        pageParams: [null],
      },
      { updatedAt: NOW },
    );
    return (
      <QueryClientProvider client={client}>
        <div className="mx-auto min-h-dvh max-w-md bg-gray-0 px-20 py-16">
          <ImportList filter={filter} onConsentRequired={fn()} />
        </div>
      </QueryClientProvider>
    );
  },
  args: { filter: 'ALL', cards: CARDS },
} satisfies Meta<ImportListStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {};

export const Unclassified: Story = {
  args: {
    filter: 'UNCLASSIFIED',
    cards: CARDS.filter((card) => card.memoNeeded),
  },
};

export const EmptyAll: Story = {
  args: { cards: [] },
};

export const EmptyUnclassified: Story = {
  args: { filter: 'UNCLASSIFIED', cards: [] },
};

/** 목록을 받지 못했을 때 — 화면의 `QueryBoundary` 가 목록 대신 그린다 */
export const LoadError: Story = {
  render: () => <ImportLoadError onRetry={fn()} />,
};

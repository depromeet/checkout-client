import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClientProvider } from '@tanstack/react-query';
import { fn } from 'storybook/test';

import { getItemSchema } from '@/features/collection/api/get-item.schema';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';
import { CollectionItemDetailContent } from '@/features/collection/components/CollectionItemDetailContent';
import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';
import { CollectionItemDetailMedia } from '@/features/collection/components/CollectionItemDetailMedia';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { ROUTES } from '@/lib/routes';

const ITEM = getItemSchema.parse({
  itemId: 55,
  title: '수집된 콘텐츠 제목이 들어가는 영역',
  thumbnailUrl: null,
  platform: 'BLOG',
  platformName: '블로그',
  savedAt: '2026-11-30T03:00:00Z',
  originalUrl: 'https://example.com/post',
  confirmed: false,
  bookmarked: false,
  memo: '가져오기 과정에서 사용자가 작성한 메모가 들어가는 영역',
  category: { code: 'DESIGN', name: '디자인·아이디어' },
  processStatus: 'DONE',
  failReason: null,
  retry: 'HIDDEN',
  linkOnly: false,
  reclassify: 'HIDDEN',
  reclassifyResult: null,
});

const LINK_ONLY = {
  ...ITEM,
  platform: 'OTHER',
  platformName: 'Instagram',
  title: null,
  memo: null,
  category: null,
  linkOnly: true,
} as const;

const meta = {
  title: '컬렉션/저장물 상세',
  component: CollectionItemDetailContent,
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  args: {
    item: ITEM,
    media: <CollectionItemDetailMedia thumbnailUrl={null} />,
    openingOriginal: false,
    onOpenOriginal: fn(),
  },
  decorators: [
    (Story, { args }) => (
      <QueryClientProvider client={makeQueryClient()}>
        <main className="relative mx-auto flex min-h-dvh max-w-md flex-col">
          <CollectionItemDetailHeader backHref={ROUTES.collectionAll} />
          <div className="absolute top-8 right-12">
            <CollectionBookmarkButton
              itemId={args.item.itemId}
              bookmarked={args.item.bookmarked}
              placement="header"
            />
          </div>
          <Story />
        </main>
      </QueryClientProvider>
    ),
  ],
} satisfies Meta<typeof CollectionItemDetailContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LinkOnly: Story = {
  args: { item: getItemSchema.parse(LINK_ONLY) },
};

export const Reclassifying: Story = {
  args: {
    item: getItemSchema.parse({
      ...LINK_ONLY,
      reclassify: 'IN_PROGRESS',
      memo: '주말에 갈 곳',
    }),
  },
};

export const ReclassifyNotFound: Story = {
  args: {
    item: getItemSchema.parse({
      ...LINK_ONLY,
      reclassify: 'AVAILABLE',
      reclassifyResult: 'NOT_FOUND',
      memo: '주말에 갈 곳',
    }),
  },
};

export const ReclassifyLimitReached: Story = {
  args: {
    item: getItemSchema.parse({
      ...LINK_ONLY,
      reclassify: 'LIMIT_REACHED',
      memo: '주말에 갈 곳',
    }),
  },
};

export const ReclassifyMemoNotChanged: Story = {
  args: {
    item: getItemSchema.parse({
      ...LINK_ONLY,
      reclassify: 'MEMO_NOT_CHANGED',
      memo: '주말에 갈 곳',
    }),
  },
};

export const Processing: Story = {
  args: {
    item: getItemSchema.parse({
      ...ITEM,
      processStatus: 'PROCESSING',
      category: null,
      reclassify: 'NOT_READY',
    }),
  },
};

export const ProcessingFailed: Story = {
  args: {
    item: getItemSchema.parse({
      ...ITEM,
      processStatus: 'FAILED',
      failReason: 'ACCESS_DENIED',
      category: null,
    }),
  },
};

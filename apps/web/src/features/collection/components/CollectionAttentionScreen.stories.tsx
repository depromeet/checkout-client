import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClientProvider } from '@tanstack/react-query';
import { userEvent, within } from 'storybook/test';
import type { z } from 'zod';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionAttentionScreen } from '@/features/collection/components/CollectionAttentionScreen';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import {
  type AttentionGroup,
  type AttentionItem,
  attentionItemSchema,
  getAttentionItemsSchema,
} from '@/lib/api/get-attention-items.schema';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { getItemSummarySchema } from '@/lib/api/get-item-summary.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { itemQueries } from '@/lib/query/item-queries';

// 시안 "③ 확인이 필요한 정보 (IMPORT-04)" 프레임과 나란히 보려고 둔다 — 주소 · 개수는 시안 값.
// 이 화면은 #455 에서 `/collection/attention` 에 붙인다
const BRUNCH = 'https://brunch.co.kr/@msp-writer/128';
const PINTEREST = 'https://kr.pinterest.com/search/pins/?q=interior';

function attentionItem(
  itemId: number,
  originalUrl: string,
  retry: z.input<typeof attentionItemSchema>['retry'],
): AttentionItem {
  return attentionItemSchema.parse({
    card: {
      itemId,
      cardType: 'C',
      title: null,
      thumbnailUrl: null,
      platform: 'OTHER',
      platformName: originalUrl === BRUNCH ? '브런치' : '핀터레스트',
      originalUrl,
      savedAt: '2026-12-27T03:00:00Z',
      memo: null,
      confirmed: false,
      bookmarked: false,
      itemType: 'LINK',
      category: { code: 'ETC', name: '기타' },
      processStatus: retry === 'HIDDEN' ? 'DONE' : 'FAILED',
    },
    failReason: retry === 'HIDDEN' ? null : 'TEMPORARY',
    retry,
  });
}

interface AttentionStoryArgs {
  retryItems: AttentionItem[];
  memoItems: AttentionItem[];
  /** 오늘 다시 정리한 횟수 */
  usedRetries: number;
}

const meta = {
  title: '컬렉션/확인이 필요한 정보',
  render: ({ retryItems, memoItems, usedRetries }: AttentionStoryArgs) => {
    const client = makeQueryClient();
    const { queryKey } = itemQueries.limits();
    client.setQueryDefaults(queryKey, { staleTime: Infinity });
    // 초기화 시각이 지나면 한도를 다시 받는다 — 스토리를 보는 동안에는 오지 않을 하루 뒤로 둔다
    const daily = {
      limit: 5,
      resetAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    };
    client.setQueryData(
      queryKey,
      getImportLimitsSchema.parse({
        save: { ...daily, used: 0 },
        retry: { ...daily, used: usedRetries },
        reclassify: { ...daily, used: 0 },
      }),
    );
    client.setQueryData(
      memberQueries.me().queryKey,
      myInfoSchema.parse({
        memberId: 1,
        nickname: '회원',
        loginProvider: 'KAKAO',
        email: null,
        joinedAt: '2026-12-01T00:00:00Z',
        termsAgreementRequired: false,
        aiTransferAgreed: true,
      }),
    );
    client.setQueryData(
      collectionQueries.summary().queryKey,
      getItemSummarySchema.parse({
        unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
        total: { count: 48 },
        bookmarked: { count: 0 },
        recent: [],
        categories: [],
        attentionCount: retryItems.length + memoItems.length,
        inProgressCount: 0,
      }),
    );
    const seed = (group: AttentionGroup, items: AttentionItem[]) =>
      client.setQueryData(collectionQueries.attention(group).queryKey, {
        pages: [
          getAttentionItemsSchema.parse({
            counts: { retry: retryItems.length, memo: memoItems.length },
            items,
            nextCursor: null,
          }),
        ],
        pageParams: [null],
      });
    seed('RETRY', retryItems);
    seed('MEMO', memoItems);
    return (
      <QueryClientProvider client={client}>
        <CollectionAttentionScreen />
      </QueryClientProvider>
    );
  },
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  args: {
    retryItems: [
      attentionItem(1, BRUNCH, 'AVAILABLE'),
      attentionItem(2, BRUNCH, 'AVAILABLE'),
    ],
    memoItems: [
      attentionItem(3, BRUNCH, 'HIDDEN'),
      attentionItem(4, PINTEREST, 'HIDDEN'),
    ],
    usedRetries: 0,
  },
} satisfies Meta<AttentionStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 "확인이 필요한 정보 · 기본" 5804:26956 */
export const Default: Story = {};

/** 시안 "메모 쓰는 중" 5804:27029 — 칸을 누르면 [취소] · [저장]이 나온다 */
export const MemoWriting: Story = {
  args: { retryItems: [] },
  play: async ({ canvasElement }) => {
    const [field] = within(canvasElement).getAllByRole('textbox');
    await userEvent.type(field, '메모 입력 중..');
  },
};

/** 시안 "확인이 필요한 이유 바텀시트 · 다시 정리하기" 5417:11755 */
export const ReasonSheet: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', {
        name: '왜 정리하지 못했나요?',
      }),
    );
  },
};

/** 시안 "다시 정리 한도 소진" 5804:26892 */
export const RetryLimitUsedUp: Story = {
  args: { memoItems: [], usedRetries: 5 },
};

/** 다시 정리 중인 카드와, 하루 한도로 실패해 오늘은 다시 정리할 수 없는 카드 */
export const RetryStates: Story = {
  args: {
    retryItems: [
      attentionItem(1, BRUNCH, 'IN_PROGRESS'),
      attentionItem(2, BRUNCH, 'WAIT_NEXT_DAY'),
      attentionItem(3, PINTEREST, 'AVAILABLE'),
    ],
    memoItems: [],
    usedRetries: 2,
  },
};

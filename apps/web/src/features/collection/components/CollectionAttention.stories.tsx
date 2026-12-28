import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClientProvider } from '@tanstack/react-query';
import type { z } from 'zod';

import {
  type AttentionItem,
  attentionItemSchema,
} from '@/features/collection/api/get-attention-items.schema';
import { AttentionHeading } from '@/features/collection/components/AttentionHeading';
import { AttentionMemoGroup } from '@/features/collection/components/AttentionMemoGroup';
import { AttentionRetryGroup } from '@/features/collection/components/AttentionRetryGroup';
import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { itemQueries } from '@/lib/query/item-queries';
import { ROUTES } from '@/lib/routes';

// 시안 "③ 확인이 필요한 정보 (IMPORT-04)" 프레임과 나란히 보려고 둔다 — 주소 · 개수는 시안 값.
// 서버 값이 올라오면 목록 화면이 이 순서로 그린다(#453)
const NOW = new Date('2026-12-28T12:00:00+09:00');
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
    const shared = {
      now: NOW,
      isConsentWithdrawn: false,
      onConsentRequired: () => undefined,
    };
    return (
      <QueryClientProvider client={client}>
        <CollectionItemDetailHeader backHref={ROUTES.collection} />
        <AttentionHeading count={retryItems.length + memoItems.length} />
        <div className="flex flex-col gap-40 px-20 pt-40 pb-24">
          {retryItems.length > 0 && (
            <AttentionRetryGroup
              {...shared}
              count={retryItems.length}
              items={retryItems}
              onRetryAll={() => undefined}
              isRetryingAll={false}
            />
          )}
          {memoItems.length > 0 && (
            <AttentionMemoGroup
              {...shared}
              count={memoItems.length}
              items={memoItems}
              onSaved={() => undefined}
              onSaveFailed={() => undefined}
            />
          )}
        </div>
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

/** 시안 "메모 쓰는 중" 5804:27029 — 칸에 쓰면 [취소] · [저장]이 나온다 */
export const MemoOnly: Story = { args: { retryItems: [] } };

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

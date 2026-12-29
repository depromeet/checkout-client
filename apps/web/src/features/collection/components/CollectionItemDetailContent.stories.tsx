import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClientProvider } from '@tanstack/react-query';
import { expect, fn, userEvent, within } from 'storybook/test';

import { getCategoriesSchema } from '@/features/collection/api/get-categories.schema';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';
import { CollectionItemDeleteMenu } from '@/features/collection/components/CollectionItemDeleteMenu';
import { CollectionItemDetailContent } from '@/features/collection/components/CollectionItemDetailContent';
import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';
import { CollectionItemDetailMedia } from '@/features/collection/components/CollectionItemDetailMedia';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { itemQueries } from '@/lib/query/item-queries';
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

/** 시안 "재분류" 화면들의 저장물 — 정리가 끝난 미분류, 여러 줄 메모 */
const UNCLASSIFIED = {
  ...ITEM,
  category: null,
  memo: '입력한 내용이 여러 줄로 들어가요.\n줄이 길어지면 영역 안에서 이어져요.',
} as const;

const RESET_AT = '2026-12-12T15:00:00Z';

/** [다시 정리하기] 오른쪽 "오늘 N회 남음" 을 그리도록 오늘 한도(I-4)를, 카테고리 고르기 시트를 위해 카테고리 목록(S-8)을 심은 캐시 */
function storyQueryClient() {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    collectionQueries.categories().queryKey,
    getCategoriesSchema.parse({
      categories: [
        { code: 'PLACE', name: '맛집·장소' },
        { code: 'SHOPPING', name: '제품·쇼핑' },
        { code: 'LIFESTYLE', name: '레시피·생활' },
        { code: 'WORK_STUDY', name: '업무·학습' },
        { code: 'CONTENT', name: '콘텐츠·아티클' },
        { code: 'DESIGN', name: '디자인·아이디어' },
        { code: 'BENEFIT', name: '쿠폰·티켓·기프티콘' },
        { code: 'ETC', name: '기타' },
      ],
    }),
  );
  queryClient.setQueryData(
    itemQueries.limits().queryKey,
    getImportLimitsSchema.parse({
      save: { used: 0, limit: 20, resetAt: RESET_AT },
      retry: { used: 1, limit: 5, resetAt: RESET_AT },
      reclassify: { used: 0, limit: 5, resetAt: RESET_AT },
    }),
  );
  return queryClient;
}

/** 시안 "정리 실패" 화면들의 저장물 — 카테고리 없음, 메모 없음 */
const FAILED = {
  ...ITEM,
  memo: null,
  category: null,
  processStatus: 'FAILED',
} as const;

const meta = {
  title: '컬렉션/저장물 상세',
  component: CollectionItemDetailContent,
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  args: {
    item: ITEM,
    media: <CollectionItemDetailMedia thumbnailUrl={null} />,
    embedFailed: false,
    openingOriginal: false,
    onOpenOriginal: fn(),
    consentWithdrawn: false,
    onConsentRequired: fn(),
    onNotify: fn(),
  },
  decorators: [
    (Story, { args }) => (
      <QueryClientProvider client={storyQueryClient()}>
        <main className="relative mx-auto flex min-h-dvh max-w-md flex-col">
          <CollectionItemDetailHeader backHref={ROUTES.collectionAll} />
          <div className="absolute top-8 right-8 flex">
            <CollectionBookmarkButton
              itemId={args.item.itemId}
              bookmarked={args.item.bookmarked}
              placement="header"
            />
            <CollectionItemDeleteMenu
              itemId={args.item.itemId}
              backHref={ROUTES.collectionAll}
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

/** ⋯ 더보기를 연 상태 — [저장물 삭제] 한 칸 */
export const MoreMenu: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: '더보기' }),
    );
  },
};

/**
 * 시안 "저장물 삭제 확인" — COMMON-02 확인 창.
 * 잡으려는 실패: 열자마자 버튼에 테두리가 생기거나 키보드로 이동한 버튼에 포커스 표시가 없다.
 */
export const DeleteDialog: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: '더보기' }));
    await userEvent.click(
      canvas.getByRole('menuitem', { name: '저장물 삭제' }),
    );

    const dialog = await canvas.findByRole('dialog', {
      name: '이 정보를 삭제할까요?',
    });
    const cancel = within(dialog).getByRole('button', { name: '취소' });
    const remove = within(dialog).getByRole('button', { name: '삭제' });

    await expect(within(dialog).getByRole('heading')).toHaveFocus();
    for (const button of [cancel, remove]) {
      await expect(getComputedStyle(button).outlineStyle).toBe('none');
    }

    await userEvent.tab();
    await expect(cancel).toHaveFocus();
    await expect(getComputedStyle(cancel).outlineStyle).not.toBe('none');

    await userEvent.tab();
    await expect(remove).toHaveFocus();
    await expect(getComputedStyle(remove).outlineStyle).not.toBe('none');

    await userEvent.tab({ shift: true });
    await expect(cancel).toHaveFocus();
    await userEvent.click(cancel);
    await expect(dialog).not.toHaveAttribute('open');

    await userEvent.click(canvas.getByRole('button', { name: '더보기' }));
    await userEvent.click(
      canvas.getByRole('menuitem', { name: '저장물 삭제' }),
    );
    await expect(within(dialog).getByRole('heading')).toHaveFocus();
  },
};

/** 시안 "메모 200자 초과"(4005:21932) — 200자에서 더 입력되지 않고 칸 아래에 알린다 */
export const MemoAtLimit: Story = {
  args: {
    item: getItemSchema.parse({
      ...ITEM,
      memo: '200자 입력됨'.repeat(25).slice(0, 200),
    }),
  },
};

/** 시안 "카테고리 변경 시트"(3658:116069) — 카테고리 줄의 › 를 누른 상태 */
export const CategorySheet: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(
      within(canvasElement).getByRole('button', { name: /카테고리/ }),
    );
  },
};

/** 시안 "정리 완료 · 동의 철회 후"(3177:30605) — 메모 · 카테고리를 숨기지 않고 누르면 안내 창(COMMON-03) */
export const ConsentWithdrawn: Story = {
  args: { item: getItemSchema.parse(LINK_ONLY), consentWithdrawn: true },
};

export const LinkOnly: Story = {
  args: { item: getItemSchema.parse(LINK_ONLY) },
};

/** 시안 "정리 완료 · 링크만 저장됨 (임베드 실패)" 2982:44870 — 기본 이미지 자리와 안내 상자의 실패 줄 */
export const EmbedFailed: Story = {
  args: { item: getItemSchema.parse(LINK_ONLY), embedFailed: true },
};

export const Reclassifying: Story = {
  args: {
    item: getItemSchema.parse({
      ...UNCLASSIFIED,
      reclassify: 'IN_PROGRESS',
    }),
  },
};

export const ReclassifyNotFound: Story = {
  args: {
    item: getItemSchema.parse({
      ...UNCLASSIFIED,
      reclassify: 'MEMO_NOT_CHANGED',
      reclassifyResult: 'NOT_FOUND',
    }),
  },
};

export const ReclassifyLimitReached: Story = {
  args: {
    item: getItemSchema.parse({
      ...UNCLASSIFIED,
      reclassify: 'LIMIT_REACHED',
    }),
  },
};

export const ReclassifyMemoNotChanged: Story = {
  args: {
    item: getItemSchema.parse({
      ...UNCLASSIFIED,
      reclassify: 'MEMO_NOT_CHANGED',
    }),
  },
};

/** 시안 "정리 전" (4056:22757) */
export const Pending: Story = {
  args: {
    item: getItemSchema.parse({
      ...ITEM,
      processStatus: 'PENDING',
      category: null,
      reclassify: 'NOT_READY',
    }),
  },
};

/** 시안 "정리 중" (4056:22833) */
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

/** 시안 "정리 실패 · 일시적 오류 · 재시도 가능" (2942:22063) */
export const FailedTemporary: Story = {
  args: {
    item: getItemSchema.parse({
      ...FAILED,
      failReason: 'TEMPORARY',
      retry: 'AVAILABLE',
    }),
  },
};

/** 시안 "정리 실패 · 일시적 오류 · 다시 정리 5회 소진" (2982:43844) */
export const FailedRetryLimitReached: Story = {
  args: {
    item: getItemSchema.parse({
      ...FAILED,
      failReason: 'TEMPORARY',
      retry: 'LIMIT_REACHED',
    }),
  },
};

/** 시안 "정리 실패 · 원문 접근 제한" (2947:23205) */
export const FailedAccessDenied: Story = {
  args: {
    item: getItemSchema.parse({
      ...FAILED,
      failReason: 'ACCESS_DENIED',
      retry: 'HIDDEN',
    }),
  },
};

/** 시안 "정리 실패 · 정리 한도 초과 · 실패 당일" (2947:23273) */
export const FailedDailyLimit: Story = {
  args: {
    item: getItemSchema.parse({
      ...FAILED,
      failReason: 'DAILY_LIMIT',
      retry: 'WAIT_NEXT_DAY',
    }),
  },
};

/** 정리 실패 · 카테고리 있음 — 안내는 카테고리가 없을 때와 같다(#424) */
export const FailedWithCategory: Story = {
  args: {
    item: getItemSchema.parse({
      ...ITEM,
      memo: null,
      processStatus: 'FAILED',
      failReason: 'TEMPORARY',
      retry: 'AVAILABLE',
    }),
  },
};

/** 카테고리 있는 정리 실패를 다시 정리하는 중 (spec S-3 `retry` IN_PROGRESS) */
export const FailedWithCategoryRetrying: Story = {
  args: {
    item: getItemSchema.parse({
      ...ITEM,
      memo: null,
      processStatus: 'FAILED',
      failReason: 'TEMPORARY',
      retry: 'IN_PROGRESS',
    }),
  },
};

/** 열 수 없는 원문 주소 — Inline Alert Restricted 와 누를 수 없는 [원문 보기] */
export const UnsafeOriginalUrl: Story = {
  args: {
    item: getItemSchema.parse({
      ...ITEM,
      originalUrl: 'data:text/plain,example',
    }),
  },
};

export const Confirmed: Story = {
  args: { item: getItemSchema.parse({ ...ITEM, confirmed: true }) },
};

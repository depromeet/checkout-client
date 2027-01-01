import { ReadonlyURLSearchParams } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useSearchParams } from '@storybook/nextjs-vite/navigation.mock';
import { QueryClientProvider } from '@tanstack/react-query';
import { spyOn } from 'storybook/test';
import type { z } from 'zod';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CategoryPickerSheet } from '@/features/collection/components/CategoryPickerSheet';
import { CollectionItemsScreen } from '@/features/collection/components/CollectionItemsScreen';
import {
  isOrganizing,
  type ListKind,
  type ListView,
  listViewHref,
  toListConditions,
} from '@/features/collection/utils';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import {
  getItemSummarySchema,
  type SummaryCategory,
} from '@/lib/api/get-item-summary.schema';
import {
  getItemsSchema,
  type ListCard,
  type ListConditions,
  type ListCounts,
  listCardSchema,
} from '@/lib/api/get-items.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

// 시안 "② 목록 · 카테고리별 보기 (INSIGHT-02 · 04 · 06)" 프레임과 나란히 보려고 둔다 — 제목 문구 · 개수는 시안 값.
// 서버 값이 올라오면 이 화면을 목록에 붙인다(#455)
const SHORT_TITLE = '콘텐츠 제목 두 줄까지 표시';
const LONG_TITLE = '콘텐츠 제목 두 줄까지 표시 콘텐츠 제목 두 줄까지 표시';

function cards(inputs: Partial<z.input<typeof listCardSchema>>[]): ListCard[] {
  return inputs.map((input, index) =>
    listCardSchema.parse({
      itemId: index + 1,
      cardType: 'B',
      title: SHORT_TITLE,
      thumbnailUrl: null,
      platform: 'OTHER',
      platformName: '브런치',
      originalUrl: 'https://example.com',
      savedAt: '2026-12-27T03:00:00Z',
      memo: null,
      confirmed: true,
      bookmarked: false,
      itemType: 'LINK',
      category: { code: 'DESIGN', name: '디자인·아이디어' },
      processStatus: 'DONE',
      ...input,
    }),
  );
}

// 시안 시트의 순서대로 나오게 개수를 준다
const CATEGORIES: SummaryCategory[] = [
  { code: 'PLACE', name: '맛집·장소', count: 8, thumbnailUrl: null },
  { code: 'SHOPPING', name: '제품·쇼핑', count: 7, thumbnailUrl: null },
  { code: 'LIFESTYLE', name: '레시피·생활', count: 6, thumbnailUrl: null },
  { code: 'WORK_STUDY', name: '업무·학습', count: 5, thumbnailUrl: null },
  { code: 'CONTENT', name: '콘텐츠·아티클', count: 4, thumbnailUrl: null },
  { code: 'DESIGN', name: '디자인·아이디어', count: 3, thumbnailUrl: null },
  { code: 'BENEFIT', name: '쿠폰·티켓·기프티콘', count: 2, thumbnailUrl: null },
  { code: 'ETC', name: '기타', count: 1, thumbnailUrl: null },
];

interface ListStoryArgs {
  kind: ListKind;
  /** 처음 보는 것. 누르면 스토리 안에서 바뀐다 */
  view: ListView;
  counts: ListCounts;
  items: ListCard[];
  isConsentWithdrawn: boolean;
  isFailed: boolean;
}

const NOTHING_PICKED: ListView = {
  categoryCode: null,
  itemType: null,
  isUnconfirmedOnly: false,
};
const ORGANIZING = { processStatus: 'PENDING', category: null } as const;

/** 시트에서 고르거나 탭을 눌러도 서버를 부르지 않게, 볼 수 있는 목록을 모두 방금 받은 것처럼 심는다 */
function seededClient(args: ListStoryArgs) {
  const client = makeQueryClient();
  // 심어 둔 실패를 열자마자 다시 받지 않고 그대로 보인다
  const { queries } = client.getDefaultOptions();
  client.setDefaultOptions({ queries: { ...queries, retryOnMount: false } });
  client.setQueryData(
    memberQueries.me().queryKey,
    myInfoSchema.parse({
      memberId: 1,
      nickname: '회원',
      loginProvider: 'KAKAO',
      email: null,
      joinedAt: '2026-12-01T00:00:00Z',
      termsAgreementRequired: false,
      aiTransferAgreed: !args.isConsentWithdrawn,
    }),
  );
  client.setQueryData(
    collectionQueries.summary().queryKey,
    getItemSummarySchema.parse({
      unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
      total: { count: args.counts.link + args.counts.image },
      bookmarked: { count: 0 },
      recent: [],
      categories: CATEGORIES,
      inProgressCount: args.items.filter(isOrganizing).length,
    }),
  );

  const seed = (conditions: ListConditions, items: ListCard[], count: number) =>
    client.setQueryData(
      collectionQueries.list(args.kind, conditions).queryKey,
      {
        pages: [
          getItemsSchema.parse({
            count,
            counts: args.counts,
            items,
            nextCursor: null,
          }),
        ],
        pageParams: [null],
      },
    );
  const { link, image, unconfirmed } = args.counts;
  const tabs =
    args.kind === 'BOOKMARKED'
      ? [{ itemType: null, count: link + image }]
      : [
          { itemType: 'LINK' as const, count: link },
          { itemType: 'IMAGE' as const, count: image },
        ];
  for (const code of [null, ...CATEGORIES.map((category) => category.code)])
    for (const { itemType, count } of tabs) {
      const conditions = toListConditions(code, itemType);
      if (args.isFailed) {
        client
          .getQueryCache()
          .build(client, {
            queryKey: collectionQueries.list(args.kind, conditions).queryKey,
          })
          .setState({
            status: 'error',
            error: ApiError.fromNetwork(new TypeError('연결 끊김'), '/items'),
          });
        continue;
      }
      seed(conditions, count === 0 ? [] : args.items, count);
      seed(
        { ...conditions, confirmed: false },
        args.items.filter((item) => !item.confirmed),
        unconfirmed,
      );
    }
  return client;
}

function ListStory(args: ListStoryArgs) {
  const [client] = useState(() => seededClient(args));
  return (
    <QueryClientProvider client={client}>
      <div className="flex min-h-dvh flex-col">
        <CollectionItemsScreen kind={args.kind} />
      </div>
    </QueryClientProvider>
  );
}

/**
 * 화면이 `history.replaceState` 로 바꾸는 주소를 스토리가 대신 쥔다 — 누르면 스토리 안에서도 바뀌고, 스토리 창의 주소는 그대로다.
 * Next 라우터가 `useSearchParams` 를 맞춰 주는 것과 같다
 */
function mockAddress(href: string) {
  const searchOf = (url: string) => new URL(url, window.location.origin).search;
  let search = searchOf(href);
  const listeners = new Set<() => void>();
  const subscribe = (notify: () => void) => {
    listeners.add(notify);
    return () => listeners.delete(notify);
  };
  useSearchParams.mockImplementation(function useAddress() {
    return new ReadonlyURLSearchParams(
      useSyncExternalStore(subscribe, () => search),
    );
  });
  const replaceState = spyOn(window.history, 'replaceState').mockImplementation(
    (_state, _title, url) => {
      search = searchOf(String(url));
      listeners.forEach((notify) => notify());
    },
  );
  return () => replaceState.mockRestore();
}

const meta = {
  title: '컬렉션/새 목록',
  render: (args: ListStoryArgs) => <ListStory {...args} />,
  beforeEach: ({ args }) => mockAddress(listViewHref(args.kind, args.view)),
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  args: {
    kind: 'ALL',
    view: NOTHING_PICKED,
    counts: { link: 36, image: 12, unconfirmed: 2 },
    isConsentWithdrawn: false,
    isFailed: false,
    items: cards([
      ORGANIZING,
      { ...ORGANIZING, title: LONG_TITLE },
      ORGANIZING,
      ORGANIZING,
      { title: LONG_TITLE, memo: '나중에 다시 보기', confirmed: false },
      {},
      { confirmed: false },
    ]),
  },
} satisfies Meta<ListStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 "전체 목록 · 기본" 5804:27937 */
export const Default: Story = {};

/** 시안 "카테고리 목록 · 전체" 5804:29195 — 제목을 누르면 열리는 카테고리 선택 시트 */
export const CategoryPicker: Story = {
  render: () => (
    <CategoryPickerSheet
      open
      onOpenChange={() => undefined}
      categories={CATEGORIES}
      value={null}
      onValueChange={() => undefined}
    />
  ),
};

/** 시안 "카테고리 목록 · 미확인만 보기" 5804:29259 */
export const UnconfirmedOnly: Story = {
  args: {
    view: {
      ...NOTHING_PICKED,
      categoryCode: 'DESIGN',
      isUnconfirmedOnly: true,
    },
    counts: { link: 48, image: 16, unconfirmed: 7 },
    items: cards([
      {},
      { title: LONG_TITLE },
      {},
      {},
      { title: LONG_TITLE, memo: '나중에 다시 보기' },
      {},
      {},
    ]).map((item) => ({ ...item, confirmed: false })),
  },
};

/** 시안 "북마크 목록 · 기본" 5804:28017 — 탭과 카테고리 선택이 없다. 미확인이 0개라 "미확인만 보기"를 누를 수 없다 */
export const Bookmarked: Story = {
  args: {
    kind: 'BOOKMARKED',
    counts: { link: 36, image: 12, unconfirmed: 0 },
    items: cards(Array.from({ length: 8 }, () => ({ bookmarked: true }))),
  },
};

/** 카테고리별 대체 이미지 8종과 카드 유형 · 저장 시점. 뒤 세 장은 메모 · 플랫폼 이름 · 원문 주소가 제목인 C 유형이다 */
export const CardCases: Story = {
  args: {
    counts: { link: 11, image: 0, unconfirmed: 0 },
    items: cards([
      { category: { code: 'PLACE', name: '맛집·장소' } },
      { category: { code: 'SHOPPING', name: '제품·쇼핑' } },
      { category: { code: 'LIFESTYLE', name: '레시피·생활' } },
      { category: { code: 'WORK_STUDY', name: '업무·학습' } },
      { category: { code: 'CONTENT', name: '콘텐츠·아티클' } },
      { category: { code: 'DESIGN', name: '디자인·아이디어' } },
      {
        category: { code: 'BENEFIT', name: '쿠폰·티켓·기프티콘' },
        memo: '연말까지',
        savedAt: '2025-11-30T03:00:00Z',
      },
      { category: { code: 'ETC', name: '기타' } },
      {
        cardType: 'C',
        title: null,
        memo: '주말에 가볼 성수 베이커리',
        savedAt: '2026-11-30T03:00:00Z',
      },
      { cardType: 'C', title: null, platformName: '인스타그램' },
      {
        cardType: 'C',
        title: null,
        platformName: null,
        originalUrl: 'https://10.0.0.1/a/very/long/path/that/keeps/going/on',
      },
    ]),
  },
};

/** 시안 "전체 목록 · 정리 멈춤" 6641:26872 — 외부 AI 전송 동의를 철회한 동안. 멈춘 카드는 누를 수 없다 (COMMON-03) */
export const Stopped: Story = {
  args: {
    isConsentWithdrawn: true,
    counts: { link: 48, image: 16, unconfirmed: 2 },
    items: cards([
      ORGANIZING,
      ORGANIZING,
      ORGANIZING,
      ORGANIZING,
      { title: LONG_TITLE, memo: '나중에 다시 보기' },
      {},
    ]),
  },
};

/** 시안 "목록 · 빈 탭" 5804:29297 */
export const EmptyTab: Story = {
  args: {
    view: { ...NOTHING_PICKED, itemType: 'LINK' },
    counts: { link: 0, image: 12, unconfirmed: 0 },
  },
};

/** 이미지만 있으면 이미지 탭을 먼저 연다 (INSIGHT-04) */
export const ImagesOnly: Story = {
  args: { counts: { link: 0, image: 12, unconfirmed: 2 } },
};

/** 시안 "북마크 목록 · 0개" 5804:28035 */
export const EmptyBookmark: Story = {
  args: {
    kind: 'BOOKMARKED',
    counts: { link: 0, image: 0, unconfirmed: 0 },
    items: [],
  },
};

/** 시안 "목록 · 불러오기 실패" 5804:29285 — 제목과 탭은 남고 탭의 개수는 숨긴다 */
export const LoadError: Story = { args: { isFailed: true } };

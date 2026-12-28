import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClientProvider } from '@tanstack/react-query';
import type { z } from 'zod';

import { CategoryPickerSheet } from '@/features/collection/components/CategoryPickerSheet';
import { CollectionListBlank } from '@/features/collection/components/CollectionListBlank';
import { CollectionListCard } from '@/features/collection/components/CollectionListCard';
import { CollectionListTitleBar } from '@/features/collection/components/CollectionListTitleBar';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import {
  type ItemTypeFilter,
  ItemTypeTab,
} from '@/features/collection/components/ItemTypeTab';
import { ListFilterBar } from '@/features/collection/components/ListFilterBar';
import type { SummaryCategory } from '@/lib/api/get-item-summary.schema';
import {
  type ListCard,
  type ListCounts,
  listCardSchema,
} from '@/lib/api/get-items.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

// 시안 "② 목록 · 카테고리별 보기 (INSIGHT-02 · 04 · 06)" 프레임과 나란히 보려고 둔다 — 제목 문구 · 개수는 시안 값.
// 서버 값이 올라오면 목록 화면이 이 순서로 그린다(#449)
const NOW = new Date('2026-12-28T12:00:00+09:00');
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
  /** 처음 보는 카테고리. 전체면 null */
  categoryCode: string | null;
  /** 북마크 목록은 카테고리를 고르지 않는다 */
  canPickCategory: boolean;
  isPickerOpen: boolean;
  /** 북마크 목록에는 탭이 없다 */
  hasTab: boolean;
  counts: ListCounts;
  count: number;
  isUnconfirmedOnly: boolean;
  isConsentWithdrawn: boolean;
  items: ListCard[];
}

const ORGANIZING = { processStatus: 'PENDING', category: null } as const;

function ListStory(args: ListStoryArgs) {
  const [tab, setTab] = useState<ItemTypeFilter>('LINK');
  const [categoryCode, setCategoryCode] = useState(args.categoryCode);
  const [isPickerOpen, setIsPickerOpen] = useState(args.isPickerOpen);
  const category = CATEGORIES.find(({ code }) => code === categoryCode);
  const pickedTitle = category === undefined ? '전체' : category.name;
  const [isUnconfirmedOnly, setIsUnconfirmedOnly] = useState(
    args.isUnconfirmedOnly,
  );
  return (
    <QueryClientProvider client={makeQueryClient()}>
      <CollectionListTitleBar
        title={args.canPickCategory ? pickedTitle : '북마크'}
        onPickCategory={
          args.canPickCategory ? () => setIsPickerOpen(true) : null
        }
      />
      {args.hasTab && (
        <ItemTypeTab value={tab} onValueChange={setTab} counts={args.counts} />
      )}
      <ListFilterBar
        count={args.count}
        isUnconfirmedOnly={isUnconfirmedOnly}
        onUnconfirmedOnlyChange={setIsUnconfirmedOnly}
        unconfirmedCount={args.counts.unconfirmed}
      />
      <ul className="px-20">
        {args.items.map((item) => (
          <li key={item.itemId}>
            <CollectionListCard
              item={item}
              source="all"
              now={NOW}
              isConsentWithdrawn={args.isConsentWithdrawn}
              onOrganizingPress={() => undefined}
            />
          </li>
        ))}
      </ul>
      <CategoryPickerSheet
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        categories={CATEGORIES}
        value={categoryCode}
        onValueChange={setCategoryCode}
      />
    </QueryClientProvider>
  );
}

const meta = {
  title: '컬렉션/새 목록',
  render: (args: ListStoryArgs) => <ListStory {...args} />,
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  args: {
    categoryCode: null,
    canPickCategory: true,
    isPickerOpen: false,
    hasTab: true,
    counts: { link: 36, image: 12, unconfirmed: 2 },
    count: 36,
    isUnconfirmedOnly: false,
    isConsentWithdrawn: false,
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
export const CategoryPicker: Story = { args: { isPickerOpen: true } };

/** 시안 "카테고리 목록 · 미확인만 보기" 5804:29259 */
export const UnconfirmedOnly: Story = {
  args: {
    categoryCode: 'DESIGN',
    counts: { link: 48, image: 16, unconfirmed: 7 },
    count: 7,
    isUnconfirmedOnly: true,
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
    canPickCategory: false,
    hasTab: false,
    counts: { link: 36, image: 12, unconfirmed: 0 },
    count: 48,
    items: cards(Array.from({ length: 8 }, () => ({ bookmarked: true }))),
  },
};

/** 카테고리별 대체 이미지 8종과 카드 유형 · 저장 시점. 뒤 세 장은 메모 · 플랫폼 이름 · 원문 주소가 제목인 C 유형이다 */
export const CardCases: Story = {
  args: {
    counts: { link: 11, image: 0, unconfirmed: 0 },
    count: 11,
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

/** 외부 AI 전송 동의를 철회한 동안 — 정리가 멈춘 카드는 누를 수 없다 (COMMON-03) */
export const Stopped: Story = {
  args: { isConsentWithdrawn: true, items: cards([ORGANIZING, {}]) },
};

/** 시안 "목록 · 빈 탭" 5804:29297 */
export const EmptyTab: Story = {
  render: () => (
    <div className="flex h-dvh flex-col">
      <CollectionListTitleBar title="전체" onPickCategory={() => undefined} />
      <ItemTypeTab
        value="LINK"
        onValueChange={() => undefined}
        counts={{ link: 0, image: 12 }}
      />
      <CollectionListBlank kind="LINK" />
    </div>
  ),
};

/** 시안 "북마크 목록 · 0개" 5804:28035 */
export const EmptyBookmark: Story = {
  render: () => (
    <div className="flex h-dvh flex-col">
      <CollectionListTitleBar title="북마크" onPickCategory={null} />
      <CollectionListBlank kind="BOOKMARKED" />
    </div>
  ),
};

/** 시안 "목록 · 불러오기 실패" 5804:29285 — 제목과 탭은 남고 탭의 개수는 숨긴다 */
export const LoadError: Story = {
  render: () => (
    <div className="flex h-dvh flex-col">
      <CollectionListTitleBar title="전체" onPickCategory={() => undefined} />
      <ItemTypeTab value="LINK" onValueChange={() => undefined} counts={null} />
      <div className="flex flex-1 flex-col justify-center">
        <CollectionLoadError onRetry={() => undefined} />
      </div>
    </div>
  ),
};

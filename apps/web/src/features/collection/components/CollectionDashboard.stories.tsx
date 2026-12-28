import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { z } from 'zod';

import {
  getItemInsightSchema,
  type ItemInsight,
} from '@/features/collection/api/get-item-insight.schema';
import { AttentionBanner } from '@/features/collection/components/AttentionBanner';
import { CategoryShelf } from '@/features/collection/components/CategoryShelf';
import { CountCards } from '@/features/collection/components/CountCards';
import { DashboardSkeleton } from '@/features/collection/components/DashboardSkeleton';
import { InsightHeadline } from '@/features/collection/components/InsightHeadline';
import {
  type SummaryCategory,
  summaryCategorySchema,
} from '@/lib/api/get-item-summary.schema';

// 시안 "① 대시보드 (INSIGHT-01 · 03)" 프레임과 나란히 보려고 둔다 — 문구 · 개수는 시안 값.
// 서버 값이 올라오면 컬렉션 첫 화면이 이 순서로 그린다(#446)
const THUMBNAIL = new URL('/collection-thumbnail.svg', window.location.origin)
  .href;

const NAMES = {
  PLACE: '맛집·장소',
  SHOPPING: '제품·쇼핑',
  LIFESTYLE: '레시피·생활',
  WORK_STUDY: '업무·학습',
  CONTENT: '콘텐츠·아티클',
  DESIGN: '디자인·아이디어',
  BENEFIT: '쿠폰·티켓·기프티콘',
  ETC: '기타',
} as const;
type Code = keyof typeof NAMES;

function categories(
  counts: Partial<Record<Code, number>>,
  thumbnailUrl: string | null,
): SummaryCategory[] {
  const allCounts = new Map(Object.entries(counts));
  return Object.entries(NAMES).map(([code, name]) =>
    summaryCategorySchema.parse({
      code,
      name,
      count: allCounts.get(code) ?? 0,
      thumbnailUrl,
    }),
  );
}

function insight(
  input: z.input<typeof getItemInsightSchema>['insight'],
): ItemInsight | null {
  return getItemInsightSchema.parse({ insight: input }).insight;
}

interface DashboardStoryArgs {
  insight: ItemInsight | null;
  total: number;
  bookmarked: number;
  attention: number;
  categories: SummaryCategory[];
}

const FULL = {
  DESIGN: 14,
  PLACE: 12,
  WORK_STUDY: 8,
  CONTENT: 5,
  SHOPPING: 4,
  LIFESTYLE: 3,
  BENEFIT: 1,
  ETC: 1,
};

const meta = {
  title: '컬렉션/새 대시보드',
  render: (args: DashboardStoryArgs) => (
    <>
      <InsightHeadline insight={args.insight} totalCount={args.total} />
      <div className="flex flex-col gap-12 px-[22px] py-16">
        <CountCards
          counts={{ total: args.total, bookmarked: args.bookmarked }}
        />
        {args.attention > 0 && <AttentionBanner count={args.attention} />}
      </div>
      <CategoryShelf categories={args.categories} totalCount={args.total} />
    </>
  ),
  parameters: { layout: 'fullscreen' },
  args: {
    insight: insight({
      category: { code: 'DESIGN', name: NAMES.DESIGN },
      count: 12,
      thumbnailUrls: [THUMBNAIL, THUMBNAIL, THUMBNAIL],
    }),
    total: 48,
    bookmarked: 12,
    attention: 4,
    categories: categories(FULL, THUMBNAIL),
  },
} satisfies Meta<DashboardStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 "대시보드 · 기본" 5804:26562 */
export const Default: Story = {};

/** 시안 "확인이 필요한 정보 없음" 5804:28054 */
export const NoAttention: Story = { args: { attention: 0 } };

/** 썸네일이 있는 저장물이 하나도 없는 카테고리 — 대체 이미지 8종. 인사이트 그림은 1장이라 두 자리를 채운다 */
export const Fallbacks: Story = {
  args: {
    insight: insight({
      category: { code: 'BENEFIT', name: NAMES.BENEFIT },
      count: 3,
      thumbnailUrls: [THUMBNAIL],
    }),
    categories: categories(FULL, null),
  },
};

/** 시안 "카테고리 1개" 5804:28199 — PICK 이 없다 */
export const OneCategory: Story = {
  args: {
    insight: insight({
      category: { code: 'PLACE', name: NAMES.PLACE },
      count: 3,
      thumbnailUrls: [THUMBNAIL, THUMBNAIL, THUMBNAIL],
    }),
    total: 3,
    bookmarked: 1,
    attention: 0,
    categories: categories({ PLACE: 3 }, THUMBNAIL),
  },
};

/** 시안 "긴 이름 · 큰 숫자" 5804:28428 */
export const LongNameBigNumber: Story = {
  args: {
    insight: insight({
      category: { code: 'BENEFIT', name: NAMES.BENEFIT },
      count: 1234,
      thumbnailUrls: [THUMBNAIL, THUMBNAIL, THUMBNAIL],
    }),
    total: 12345,
    bookmarked: 1234,
    attention: 1234,
    categories: categories({ BENEFIT: 12345, PLACE: 1234 }, THUMBNAIL),
  },
};

/** 시안 "보여 줄 인사이트 없음" 5804:28548 */
export const NoInsight: Story = { args: { insight: null } };

/** 시안 "저장물 0개" 5804:28167 */
export const Empty: Story = {
  args: {
    insight: null,
    total: 0,
    bookmarked: 0,
    attention: 0,
    categories: categories({}, null),
  },
};

/** 모두 정리 중 — 시안 프레임이 없어 PRD 4-3 화면 상태의 문구를 저장물 0개 자리에 둔다 */
export const Organizing: Story = {
  args: {
    insight: null,
    total: 3,
    bookmarked: 0,
    attention: 0,
    categories: categories({}, null),
  },
};

/** 시안 "불러오는 중" 5804:28662 */
export const Loading: Story = { render: () => <DashboardSkeleton /> };

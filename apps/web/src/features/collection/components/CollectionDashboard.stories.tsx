import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClientProvider } from '@tanstack/react-query';
import type { z } from 'zod';

import {
  getItemInsightSchema,
  type ItemInsight,
} from '@/features/collection/api/get-item-insight.schema';
import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionDashboard } from '@/features/collection/components/CollectionDashboard';
import { DashboardSkeleton } from '@/features/collection/components/DashboardSkeleton';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import {
  getItemSummarySchema,
  type SummaryCategory,
  summaryCategorySchema,
} from '@/lib/api/get-item-summary.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

// 시안 "① 대시보드 (INSIGHT-01 · 03)" 프레임과 나란히 보려고 둔다 — 문구 · 개수는 시안 값.
// "확인이 필요한 정보" 배너는 누르면 갈 화면이 생길 때 보인다(#455)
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
  insight: ItemInsight | null | 'failed';
  total: number;
  bookmarked: number;
  attention: number;
  categories: SummaryCategory[];
}

/** 방금 받은 것처럼 캐시에 심는다 */
function seededClient(args: DashboardStoryArgs) {
  const client = makeQueryClient();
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
  if (args.insight === 'failed') {
    // 그려지면서 다시 받지 않게 해 실패한 모양을 그대로 본다
    client.setQueryDefaults(collectionQueries.insight().queryKey, {
      retryOnMount: false,
    });
    client
      .getQueryCache()
      .build(client, { queryKey: collectionQueries.insight().queryKey })
      .setState({
        status: 'error',
        error: ApiError.fromNetwork(
          new TypeError('연결 끊김'),
          '/items/insight',
        ),
      });
  } else
    client.setQueryData(collectionQueries.insight().queryKey, args.insight);
  client.setQueryData(
    collectionQueries.summary().queryKey,
    getItemSummarySchema.parse({
      unconfirmed: { count: 0, lastSavedAt: null, thumbnailUrl: null },
      total: { count: args.total },
      bookmarked: { count: args.bookmarked },
      recent: [],
      categories: args.categories,
      attentionCount: args.attention,
      inProgressCount: 0,
    }),
  );
  return client;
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
    <QueryClientProvider client={seededClient(args)}>
      <CollectionDashboard />
    </QueryClientProvider>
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

/** 시안 "인사이트만 불러오지 못함" 6876:27899 — 현황과 진열대는 그대로 보인다 */
export const InsightFailed: Story = { args: { insight: 'failed' } };

/** 시안 "불러오는 중" 5804:28662 */
export const Loading: Story = { render: () => <DashboardSkeleton /> };

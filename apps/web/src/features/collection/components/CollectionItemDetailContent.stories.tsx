import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QueryClientProvider } from '@tanstack/react-query';
import type { z } from 'zod';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';
import { CollectionItemDeleteMenu } from '@/features/collection/components/CollectionItemDeleteMenu';
import { CollectionItemDetailContent } from '@/features/collection/components/CollectionItemDetailContent';
import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';
import { CollectionItemOrganizing } from '@/features/collection/components/CollectionItemOrganizing';
import { type ItemDetail, getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { ROUTES } from '@/lib/routes';

// 시안 "④ 저장물 상세 (INSIGHT-05)" 프레임과 나란히 보려고 둔다 — 제목 · 요약 · 메모는 시안 값
const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) =>
  new Date(Date.now() - days * DAY_MS).toISOString();

function detail(patch: Partial<z.input<typeof getItemSchema>>): ItemDetail {
  return getItemSchema.parse({
    itemId: 7,
    title: '딸깍 마스코트 앵심이가 알려주는 딸깍 사용법🔎',
    thumbnailUrl: new URL('/collection-thumbnail.svg', window.location.origin)
      .href,
    platform: 'OTHER',
    platformName: '인스타그램',
    savedAt: daysAgo(3),
    originalUrl: 'https://www.instagram.com/reel/C9x2kLpSv1A',
    confirmed: false,
    bookmarked: false,
    memo: null,
    category: { code: 'DESIGN', name: '디자인·아이디어' },
    processStatus: 'DONE',
    failReason: null,
    retry: 'HIDDEN',
    linkOnly: false,
    itemType: 'LINK',
    summary:
      '공유하기만 누르면 링크가 바로 저장돼요. 인스타그램, 유튜브, 블로그, 쿠팡처럼 공유할 수 있는 서비스라면 모두 담을 수 있어요.',
    contentUnreadable: false,
    reclassify: 'HIDDEN',
    reclassifyResult: null,
    ...patch,
  } satisfies z.input<typeof getItemSchema>);
}

/** 썸네일 · 제목 · 요약이 없는 저장물 — 정리하지 못했거나 읽지 못한 링크 */
const BARE = {
  title: null,
  thumbnailUrl: null,
  summary: null,
  category: { code: 'ETC', name: '기타' },
} as const;

const CATEGORIES = [
  { code: 'PLACE', name: '맛집·장소' },
  { code: 'SHOPPING', name: '제품·쇼핑' },
  { code: 'LIFESTYLE', name: '레시피·생활' },
  { code: 'WORK_STUDY', name: '업무·학습' },
  { code: 'CONTENT', name: '콘텐츠·아티클' },
  { code: 'DESIGN', name: '디자인·아이디어' },
  { code: 'BENEFIT', name: '쿠폰·티켓·기프티콘' },
  { code: 'ETC', name: '기타' },
] as const;

interface DetailStoryArgs {
  item: ItemDetail;
  consentWithdrawn: boolean;
}

const meta = {
  title: '컬렉션/저장물 상세',
  render: ({ item, consentWithdrawn }: DetailStoryArgs) => {
    const client = makeQueryClient();
    client.setQueryData(collectionQueries.categories().queryKey, {
      categories: [...CATEGORIES],
    });
    return (
      <QueryClientProvider client={client}>
        <div className="relative flex min-h-dvh flex-col">
          <CollectionItemDetailHeader backHref={ROUTES.collectionAll} />
          <div className="absolute top-4 right-8 flex">
            <CollectionBookmarkButton
              itemId={item.itemId}
              bookmarked={item.bookmarked}
              placement="header"
            />
            <CollectionItemDeleteMenu
              itemId={item.itemId}
              backHref={ROUTES.collectionAll}
            />
          </div>
          <CollectionItemDetailContent
            item={item}
            onOpenOriginal={() => undefined}
            consentWithdrawn={consentWithdrawn}
            onConsentRequired={() => undefined}
            onNotify={() => undefined}
            onLeave={() => undefined}
          />
        </div>
      </QueryClientProvider>
    );
  },
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  args: { item: detail({}), consentWithdrawn: false },
} satisfies Meta<DetailStoryArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 "저장물 상세 · 기본" 5804:27612 */
export const Default: Story = {};

/** 시안 "저장물 상세 · 메모 있음" 5804:27645 */
export const WithMemo: Story = {
  args: {
    item: detail({
      memo: '다음 팀 회의 때 공유하기. 저장 흐름 참고하면 좋을 듯',
    }),
  },
};

/** 시안 "저장물 상세 · 이미지" 5804:27707 */
export const ImageItem: Story = {
  args: {
    item: detail({
      itemType: 'IMAGE',
      title: '이미지',
      platformName: null,
      savedAt: daysAgo(7),
    }),
  },
};

/** 상태 안내 ① 메모 필요 (시안 5804:27748) — 링크만 저장됐고 메모가 없다 */
export const MemoNeeded: Story = {
  args: { item: detail({ ...BARE, linkOnly: true }) },
};

/** 상태 안내 ② 다시 정리 가능 */
export const Retryable: Story = {
  args: {
    item: detail({
      ...BARE,
      processStatus: 'FAILED',
      failReason: 'TEMPORARY',
      retry: 'AVAILABLE',
    }),
  },
};

/** 상태 안내 ② 다시 정리하는 중 */
export const Retrying: Story = {
  args: {
    item: detail({
      ...BARE,
      processStatus: 'FAILED',
      failReason: 'TEMPORARY',
      retry: 'IN_PROGRESS',
    }),
  },
};

/** 상태 안내 ③ 오늘은 불가 */
export const RetryTomorrow: Story = {
  args: {
    item: detail({
      ...BARE,
      processStatus: 'FAILED',
      failReason: 'DAILY_LIMIT',
      retry: 'WAIT_NEXT_DAY',
    }),
  },
};

/** 상태 안내 ④ 메모로 분류 중 */
export const Classifying: Story = {
  args: {
    item: detail({
      ...BARE,
      linkOnly: true,
      memo: '성수동 카페',
      reclassify: 'IN_PROGRESS',
    }),
  },
};

/** 외부 AI 전송 동의를 철회한 동안 — 메모 칸은 꺼진 모양이고 카테고리의 › 가 없다 (COMMON-03) */
export const ConsentWithdrawn: Story = {
  args: { item: detail({ memo: '성수동 카페' }), consentWithdrawn: true },
};

/** 저장한 원문 주소를 열 수 없음 (PRD 4-3 예외) */
export const UnsafeOriginal: Story = {
  args: { item: detail({ originalUrl: 'ftp://example.com/file' }) },
};

/** 시안 "정리 중 (주소로 진입)" 5804:27805 */
export const Organizing: Story = {
  render: () => (
    <div className="relative min-h-dvh">
      <CollectionItemOrganizing />
    </div>
  ),
};

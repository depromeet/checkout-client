import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { BottomNavigation } from '@/components/bottom-navigation/BottomNavigation';
import { BottomNavItem } from '@/components/bottom-navigation/BottomNavItem';
import { DownloadSimpleIcon } from '@/components/icons/DownloadSimpleIcon';
import { SparkleIcon } from '@/components/icons/SparkleIcon';
import { SquaresFourIcon } from '@/components/icons/SquaresFourIcon';

/** 시안 탭 셋 — 이름 · 순서 · 아이콘 그대로. href 는 스토리에서만 쓰는 자리 값 */
const TABS = (
  <>
    <BottomNavItem href="/collection" icon={SquaresFourIcon}>
      컬렉션
    </BottomNavItem>
    <BottomNavItem href="/chat" icon={SparkleIcon}>
      챗봇
    </BottomNavItem>
    <BottomNavItem href="/import" icon={DownloadSimpleIcon}>
      가져오기
    </BottomNavItem>
  </>
);

const meta = {
  title: '컴포넌트/Bottom Navigation',
  component: BottomNavigation,
  args: { 'aria-label': '하단 탭', children: TABS },
  // 시안 화면 폭 375 위에 둔다
  decorators: [
    (Story) => (
      <div style={{ width: 375 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BottomNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Active=Collection */
export const ActiveCollection: Story = {
  args: { value: '/collection' },
};

/** 시안 Active=Chat */
export const ActiveChat: Story = {
  args: { value: '/chat' },
};

/** 시안 Active=Import */
export const ActiveImport: Story = {
  args: { value: '/import' },
};

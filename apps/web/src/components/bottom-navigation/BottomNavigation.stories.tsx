import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { BottomNavigation } from '@/components/bottom-navigation/BottomNavigation';
import { BottomNavItem } from '@/components/bottom-navigation/BottomNavItem';
import { ChatIcon } from '@/components/icons/ChatIcon';
import { FolderSimpleIcon } from '@/components/icons/FolderSimpleIcon';
import { UserIcon } from '@/components/icons/UserIcon';

/** 탭 셋 — 이름은 `aria-label`. href 는 스토리에서만 쓰는 자리 값 */
const TABS = (
  <>
    <BottomNavItem
      href="/collection"
      aria-label="컬렉션"
      icon={FolderSimpleIcon}
    />
    <BottomNavItem href="/chat" aria-label="챗봇" icon={ChatIcon} />
    <BottomNavItem href="/mypage" aria-label="마이페이지" icon={UserIcon} />
  </>
);

const meta = {
  title: '컴포넌트/Bottom Navigation',
  component: BottomNavigation,
  args: { 'aria-label': '하단 탭', children: TABS },
  // 시안 화면 폭 393 위에 둔다
  decorators: [
    (Story) => (
      <div style={{ width: 393 }}>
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

/** 시안 Active=MY */
export const ActiveMy: Story = {
  args: { value: '/mypage' },
};

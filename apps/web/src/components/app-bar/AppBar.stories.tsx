import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { AppBar } from '@/components/app-bar/AppBar';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { DotsThreeIcon } from '@/components/icons/DotsThreeIcon';
import { MagnifyingGlassIcon } from '@/components/icons/MagnifyingGlassIcon';

// 버튼 이름(aria-label)은 시안에 글자가 없어 아이콘 뜻으로 붙였다
const SLOTS = {
  children: '타이틀',
  leading: (
    <IconButton
      variant="ghost"
      size="medium"
      icon={CaretLeftIcon}
      aria-label="뒤로 가기"
      onClick={fn()}
    />
  ),
  trailing: (
    <>
      <IconButton
        variant="ghost"
        size="medium"
        icon={MagnifyingGlassIcon}
        aria-label="검색"
      />
      <IconButton
        variant="ghost"
        size="medium"
        icon={DotsThreeIcon}
        aria-label="더보기"
      />
    </>
  ),
};

const meta = {
  title: '컴포넌트/App Bar',
  component: AppBar,
  // 시안 화면 폭 375 위에 둔다
  decorators: [
    (Story) => (
      <div style={{ width: 375 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AppBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 Type=Default — 뒤로 가기 · 제목 왼쪽 · 액션 둘 */
export const Default: Story = {
  args: { variant: 'default', ...SLOTS },
};

/** 시안 Type=Center — 제목 가운데 */
export const Center: Story = {
  args: { variant: 'center', ...SLOTS },
};

/** 시안 Type=Large — 버튼 줄 아래 큰 제목 */
export const Large: Story = {
  args: { variant: 'large', ...SLOTS },
};

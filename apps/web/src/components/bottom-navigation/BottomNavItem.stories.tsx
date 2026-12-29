import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { BottomNavigation } from '@/components/bottom-navigation/BottomNavigation';
import { BottomNavItem } from '@/components/bottom-navigation/BottomNavItem';
import { FolderSimpleIcon } from '@/components/icons/FolderSimpleIcon';

interface BottomNavItemExampleProps {
  /** 감싼 `BottomNavigation` 이 켠 href — 칸의 href 와 같으면 Active */
  value: string;
}

/** 칸 하나만 — 상태는 감싼 `BottomNavigation` 의 value 로 정해진다. 시안 칸 72×44 */
function BottomNavItemExample({ value }: BottomNavItemExampleProps) {
  return (
    <div style={{ width: 72 }}>
      <BottomNavigation aria-label="하단 탭" value={value}>
        <BottomNavItem
          href="/collection"
          aria-label="컬렉션"
          icon={FolderSimpleIcon}
        />
      </BottomNavigation>
    </div>
  );
}

const meta = {
  title: '컴포넌트/Bottom Nav Item',
  component: BottomNavItemExample,
} satisfies Meta<typeof BottomNavItemExample>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 시안 State=Active — 바탕 `gray/50` · Fill=True 아이콘 · `gray/900` */
export const Active: Story = {
  args: { value: '/collection' },
};

/** 시안 State=Inactive — Fill=False 아이콘 · `gray/200` */
export const Inactive: Story = {
  args: { value: '' },
};

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { BottomNavigation } from '@/components/bottom-navigation/BottomNavigation';
import { BottomNavItem } from '@/components/bottom-navigation/BottomNavItem';
import { SquaresFourIcon } from '@/components/icons/SquaresFourIcon';

interface BottomNavItemExampleProps {
  /** 감싼 `BottomNavigation` 이 켠 href — 칸의 href 와 같으면 Active */
  value: string;
}

/** 칸 하나만 — 상태는 감싼 `BottomNavigation` 의 value 로 정해진다. 시안 칸 폭 125 */
function BottomNavItemExample({ value }: BottomNavItemExampleProps) {
  return (
    <div style={{ width: 125 }}>
      <BottomNavigation aria-label="하단 탭" value={value} className="border-0">
        <BottomNavItem href="/collection" icon={SquaresFourIcon}>
          컬렉션
        </BottomNavItem>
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

/** 시안 State=Active — 이름 `Caption 2/Medium` · 이름 · 아이콘 `gray/900` */
export const Active: Story = {
  args: { value: '/collection' },
};

/** 시안 State=Inactive — Regular 아이콘 · `foreground/inactive/primary` */
export const Inactive: Story = {
  args: { value: '' },
};

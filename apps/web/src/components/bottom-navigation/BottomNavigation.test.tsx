// 잡으려는 실패: 켜진 탭이 화면 낭독기에 "지금 페이지"로 안 읽히거나, 탭 둘이 같이 켜지는 것
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BottomNavigation } from '@/components/bottom-navigation/BottomNavigation';
import { BottomNavItem } from '@/components/bottom-navigation/BottomNavItem';
import { SparkleIcon } from '@/components/icons/SparkleIcon';
import { SquaresFourIcon } from '@/components/icons/SquaresFourIcon';

describe('BottomNavigation · BottomNavItem', () => {
  it('부모 value 와 href 가 같은 탭만 지금 페이지로 읽힌다', () => {
    render(
      <BottomNavigation aria-label="하단 탭" value="/chat">
        <BottomNavItem href="/collection" icon={SquaresFourIcon}>
          컬렉션
        </BottomNavItem>
        <BottomNavItem href="/chat" icon={SparkleIcon}>
          챗봇
        </BottomNavItem>
      </BottomNavigation>,
    );

    const nav = screen.getByRole('navigation', { name: '하단 탭' });
    expect(within(nav).getByRole('link', { name: '챗봇' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      within(nav).getByRole('link', { name: '컬렉션' }),
    ).not.toHaveAttribute('aria-current');
  });
});

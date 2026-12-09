// 잡으려는 실패: 켜진 탭이 화면 낭독기에 "지금 페이지"로 안 읽히거나, 탭 둘이 같이 켜지는 것,
// Android 에서 탭을 길게 누르면 "새 탭에서 열기" 메뉴가 뜨는 것 · 마우스 화면의 오른쪽 클릭 메뉴까지 막는 것
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BottomNavigation } from '@/components/bottom-navigation/BottomNavigation';
import { BottomNavItem } from '@/components/bottom-navigation/BottomNavItem';
import { SparkleIcon } from '@/components/icons/SparkleIcon';
import { SquaresFourIcon } from '@/components/icons/SquaresFourIcon';

// jsdom 에는 matchMedia 가 없다 — 기기 입력 방식만 흉내 낸다
function stubPointer({ coarse }: { coarse: boolean }) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: coarse && query === '(pointer: coarse)',
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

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

  it('손가락으로 쓰는 기기에서는 길게 눌러 뜨는 메뉴(contextmenu)를 막는다', () => {
    stubPointer({ coarse: true });
    render(
      <BottomNavigation aria-label="하단 탭" value="/chat">
        <BottomNavItem href="/chat" icon={SparkleIcon}>
          챗봇
        </BottomNavItem>
      </BottomNavigation>,
    );

    // fireEvent 는 기본 동작이 막혔으면 false 를 돌려준다
    expect(
      fireEvent.contextMenu(screen.getByRole('link', { name: '챗봇' })),
    ).toBe(false);
  });

  it('마우스 화면에서는 오른쪽 클릭 메뉴를 막지 않는다', () => {
    stubPointer({ coarse: false });
    render(
      <BottomNavigation aria-label="하단 탭" value="/chat">
        <BottomNavItem href="/chat" icon={SparkleIcon}>
          챗봇
        </BottomNavItem>
      </BottomNavigation>,
    );

    expect(
      fireEvent.contextMenu(screen.getByRole('link', { name: '챗봇' })),
    ).toBe(true);
  });
});

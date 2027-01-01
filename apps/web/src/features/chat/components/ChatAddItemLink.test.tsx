// 잡으려는 실패: [정보 담기]로 컬렉션에 와도 담기 메뉴가 열리지 않는 것, 누르기 전부터 열려 있는 것,
// 메뉴를 닫거나 다음 시트로 넘어간 뒤 컬렉션에 다시 오면 또 열리는 것(#457). 화면 이동과 뒤로 가기는 진짜 서버로 본다
import { Activity, type ComponentProps } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ChatAddItemLink } from '@/features/chat/components/ChatAddItemLink';
import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { makeQueryClient } from '@/lib/query/get-query-client';

vi.mock('next/navigation', () => ({
  usePathname: () => '/chat',
  useRouter: () => ({}),
}));

// 시험 환경의 next/link 는 라우터가 없으면 onNavigate 를 부르지 않는다 — 누르면 이동 없이 부르기만 하게 감싼다
vi.mock('next/link', async (importOriginal) => {
  const { default: Link } = await importOriginal<typeof import('next/link')>();
  return {
    default: ({ onNavigate, ...props }: ComponentProps<typeof Link>) => (
      <Link
        {...props}
        onClick={(event) => {
          event.preventDefault();
          if (onNavigate !== undefined)
            onNavigate({ preventDefault: () => undefined });
        }}
      />
    ),
  };
});

// jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
});

type Tab = 'chat' | 'collection';

/** 두 탭을 Next 처럼 <Activity> 로 숨겼다 보여 준다(cacheComponents) */
function renderTabs() {
  const queryClient = makeQueryClient();
  const tabs = (tab: Tab) => (
    <QueryClientProvider client={queryClient}>
      <CollectionAddMenuRequest>
        <Activity mode={tab === 'chat' ? 'visible' : 'hidden'}>
          <ChatAddItemLink size="medium">정보 담기</ChatAddItemLink>
        </Activity>
        <Activity mode={tab === 'collection' ? 'visible' : 'hidden'}>
          <CollectionAddMenu hideApp={false} hideImage={false}>
            컬렉션
          </CollectionAddMenu>
        </Activity>
      </CollectionAddMenuRequest>
    </QueryClientProvider>
  );
  const view = render(tabs('chat'));
  return { goTo: (tab: Tab) => view.rerender(tabs(tab)) };
}

const menu = () => screen.queryByRole('dialog', { name: '담기 메뉴' });
const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));

describe('ChatAddItemLink', () => {
  it('누르지 않고 컬렉션에 가면 담기 메뉴가 닫혀 있다', () => {
    const { goTo } = renderTabs();
    goTo('collection');
    expect(menu()).not.toBeInTheDocument();
  });

  it.each(['담기 메뉴 닫기', '링크로 담기'])(
    '누르고 컬렉션에 가면 메뉴가 열리고, [%s]를 누른 뒤에는 다시 와도 열리지 않는다',
    (action) => {
      const { goTo } = renderTabs();
      fireEvent.click(screen.getByRole('link', { name: '정보 담기' }));
      goTo('collection');
      expect(menu()).toBeVisible();

      press(action);
      expect(menu()).not.toBeInTheDocument();
      goTo('chat');
      goTo('collection');
      expect(menu()).not.toBeInTheDocument();
    },
  );
});

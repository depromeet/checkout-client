// 잡으려는 실패: 줄이 다른 곳으로 가거나 꺾쇠 아이콘이 이름에 섞이는 것, 버튼 줄이 폼을 제출하거나 꺼져도 눌리는 것, 스위치 줄을 눌러도 켜지지 않는 것
import type { FormEvent } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ListCell } from '@/components/list-cell/ListCell';

describe('ListCell', () => {
  it('href 가 있으면 글자를 이름으로 한 링크로 그린다', () => {
    render(
      <ListCell trailing="chevron" href="/mypage/account">
        계정 정보
      </ListCell>,
    );

    const link = screen.getByRole('link');
    expect(link).toHaveAccessibleName('계정 정보');
    expect(link).toHaveAttribute('href', '/mypage/account');
  });

  it('href 가 없으면 버튼 — 눌러도 감싼 폼을 제출하지 않고, 꺼지면 누름을 받지 않는다', async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    const onClick = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <ListCell trailing="chevron">로그아웃</ListCell>
        <ListCell trailing="none" disabled onClick={onClick}>
          꺼진 줄
        </ListCell>
      </form>,
    );

    await userEvent.click(screen.getByRole('button', { name: '로그아웃' }));
    await userEvent.click(screen.getByRole('button', { name: '꺼진 줄' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('Switch 줄은 글자를 이름으로 한 스위치이고, 줄을 누르면 켜진다', async () => {
    render(<ListCell trailing="switch">알림 받기</ListCell>);

    const switchInput = screen.getByRole('switch', { name: '알림 받기' });
    expect(switchInput).not.toBeChecked();
    await userEvent.click(screen.getByText('알림 받기'));
    expect(switchInput).toBeChecked();
  });
});

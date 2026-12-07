// 잡으려는 실패: 메뉴 칸이 폼 안에서 제출 버튼으로 동작하거나, 꺼진 칸이 눌리거나, 고른 칸이 화면 낭독기에 골라진 것으로 안 읽히거나, 화살표로 칸을 옮기지 못하는 것(판에 포커스가 있을 때 포함)
import type { FormEvent } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Menu } from '@/components/menu/Menu';
import { MenuItem } from '@/components/menu/MenuItem';

describe('Menu · MenuItem', () => {
  it('눌러도 감싼 폼을 제출하지 않고, 꺼지면 누름을 받지 않는다', async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    const onClick = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Menu aria-label="더보기">
          <MenuItem>새 대화 시작하기</MenuItem>
          <MenuItem variant="destructive" disabled onClick={onClick}>
            삭제
          </MenuItem>
        </Menu>
      </form>,
    );

    await userEvent.click(
      screen.getByRole('menuitem', { name: '새 대화 시작하기' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: '삭제' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('aria-checked 를 준 칸은 골라진 상태로 읽힌다', () => {
    render(
      <Menu aria-label="정렬">
        <MenuItem aria-checked>최신순</MenuItem>
        <MenuItem aria-checked={false}>오래된순</MenuItem>
      </Menu>,
    );

    expect(screen.getByRole('menuitemradio', { name: '최신순' })).toBeChecked();
    expect(
      screen.getByRole('menuitemradio', { name: '오래된순' }),
    ).not.toBeChecked();
  });

  it('위아래 화살표 · Home · End 로 꺼진 칸을 건너뛰며 포커스를 옮긴다', async () => {
    render(
      <Menu aria-label="정렬">
        <MenuItem>최신순</MenuItem>
        <MenuItem disabled>오래된순</MenuItem>
        <MenuItem>이름순</MenuItem>
        <MenuItem variant="destructive">삭제</MenuItem>
      </Menu>,
    );

    const latest = screen.getByRole('menuitem', { name: '최신순' });
    latest.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: '이름순' })).toHaveFocus();
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: '삭제' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(latest).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: '삭제' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(latest).toHaveFocus();
  });

  it('포커스가 판에 있을 때 위 화살표는 마지막 칸, 아래 화살표는 첫 칸으로 간다', async () => {
    render(
      <Menu aria-label="정렬">
        <MenuItem>최신순</MenuItem>
        <MenuItem>이름순</MenuItem>
        <MenuItem variant="destructive">삭제</MenuItem>
      </Menu>,
    );

    const menu = screen.getByRole('menu');
    menu.focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: '삭제' })).toHaveFocus();

    menu.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: '최신순' })).toHaveFocus();
  });
});

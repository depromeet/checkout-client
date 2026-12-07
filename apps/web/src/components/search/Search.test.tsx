// 잡으려는 실패: 빈 칸에도 지우기 버튼이 보이거나, 지운 뒤 초점이 칸을 떠나 바로 다시 입력하지 못하는 것
import { useState } from 'react';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Search } from '@/components/search/Search';

function SearchWithState() {
  const [value, setValue] = useState('');
  return (
    <Search
      aria-label="검색"
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onClear={() => setValue('')}
    />
  );
}

describe('Search', () => {
  it('입력이 있을 때만 지우기 버튼이 보이고, 누르면 비운 뒤 칸에 초점을 둔다', async () => {
    render(<SearchWithState />);

    const input = screen.getByRole('searchbox', { name: '검색' });
    expect(
      screen.queryByRole('button', { name: '지우기' }),
    ).not.toBeInTheDocument();

    await userEvent.type(input, '여행');
    await userEvent.click(screen.getByRole('button', { name: '지우기' }));

    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(
      screen.queryByRole('button', { name: '지우기' }),
    ).not.toBeInTheDocument();
  });
});

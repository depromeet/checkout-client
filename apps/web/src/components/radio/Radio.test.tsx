// 잡으려는 실패: 글자를 눌러도 고르지 못하거나(라벨 연결), 같은 name 의 다른 칸이 같이 켜진 채 남는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Radio } from '@/components/radio/Radio';

describe('Radio', () => {
  it('글자를 눌러 고르면 같은 name 의 다른 칸은 꺼진다', async () => {
    render(
      <fieldset>
        <Radio size="medium" name="정렬" value="최신" defaultChecked>
          최신
        </Radio>
        <Radio size="medium" name="정렬" value="오래된">
          오래된
        </Radio>
      </fieldset>,
    );

    await userEvent.click(screen.getByText('오래된'));

    expect(screen.getByRole('radio', { name: '오래된' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '최신' })).not.toBeChecked();
  });
});

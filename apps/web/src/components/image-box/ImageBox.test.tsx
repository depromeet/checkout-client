// 잡으려는 실패: 이미지 주소를 줘도 자리 표시만 남거나, 이미지에 설명(alt)이 빠지는 것, 불러오지 못한 이미지가 깨진 채 남는 것
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ImageBox } from '@/components/image-box/ImageBox';

describe('ImageBox', () => {
  it('src 가 있으면 alt 를 이름으로 가진 이미지를 그린다', () => {
    render(
      <ImageBox
        ratio="1:1"
        src="/thumbnail.png"
        alt="저장한 링크 썸네일"
        sizes="50vw"
      />,
    );

    expect(
      screen.getByRole('img', { name: '저장한 링크 썸네일' }),
    ).toBeInTheDocument();
  });

  it('이미지를 불러오지 못하면 자리 표시로 돌아가고, 주소가 바뀌면 다시 불러온다', () => {
    const { rerender } = render(
      <ImageBox
        src="https://example.com/broken.png"
        alt="저장한 링크 썸네일"
        sizes="50vw"
      />,
    );

    fireEvent.error(screen.getByRole('img', { name: '저장한 링크 썸네일' }));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();

    rerender(
      <ImageBox
        src="https://example.com/next.png"
        alt="저장한 링크 썸네일"
        sizes="50vw"
      />,
    );
    expect(
      screen.getByRole('img', { name: '저장한 링크 썸네일' }),
    ).toBeInTheDocument();
  });

  it('src 가 null 이면 이미지를 그리지 않는다', () => {
    render(<ImageBox ratio="3:2" src={null} />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('http · https · 경로가 아닌 주소는 그리지 않고, 그린 이미지는 우리 페이지 주소를 넘기지 않는다', () => {
    const { rerender } = render(
      <ImageBox src="javascript:alert(1)" alt="썸네일" sizes="50vw" />,
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();

    rerender(
      <ImageBox
        src="https://example.com/thumbnail.png"
        alt="썸네일"
        sizes="50vw"
      />,
    );
    expect(screen.getByRole('img', { name: '썸네일' })).toHaveAttribute(
      'referrerpolicy',
      'no-referrer',
    );
  });
});

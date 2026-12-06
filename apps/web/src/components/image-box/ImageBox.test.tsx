// 잡으려는 실패: 이미지 주소를 줘도 자리 표시만 남거나, 이미지에 설명(alt)이 빠지는 것
import { render, screen } from '@testing-library/react';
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

  it('src 가 null 이면 이미지를 그리지 않는다', () => {
    render(<ImageBox ratio="16:9" src={null} />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

/**
 * 시안 `App Stack`(4953:45902) — [앱에서 가져오기] 글자 앞에 겹쳐 놓는 카카오톡 · 노션 아이콘.
 * 흰 칸 28 안에 아이콘 24, 뒤 칸이 10 겹치고 카카오톡이 앞이다. 꾸밈이라 화면 낭독기는 읽지 않는다.
 */
import Image from 'next/image';

import kakaotalk from '@/assets/bulk-import/kakaotalk.svg';
import notion from '@/assets/bulk-import/notion.svg';

export function ImportAppStack() {
  return (
    <span aria-hidden="true" className="flex items-center">
      <span className="relative z-1 -mr-10 flex size-dimension-28 items-center justify-center rounded-8 bg-white">
        <Image
          src={kakaotalk}
          alt=""
          width={24}
          height={24}
          className="size-dimension-24 rounded-6 object-cover"
        />
      </span>
      <span className="flex size-dimension-28 items-center justify-center rounded-8 bg-white">
        <span className="flex size-dimension-24 items-center justify-center rounded-6 border border-gray-150 bg-gray-0">
          {/* 그림 둘레의 빈 곳까지 19 — 시안에서 보이는 로고 너비가 18 이다 */}
          <Image src={notion} alt="" width={19} height={19} />
        </span>
      </span>
    </span>
  );
}

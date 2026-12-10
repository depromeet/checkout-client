/**
 * 저장물 0개 화면의 폴더 그림 (시안 3012:60229 `Group` 160×134) — 폴더 140×134 가운데, 폴더 바로 아래에 빨간 선반(160, 두께 6.48 · primary-500).
 * 선반 자리는 md 에 좌표가 없어 시안 사진에서 쟀다 — 묶음 위에서 110.5~116.5(묶음 바닥보다 17.5 위), 폴더 앞면 바닥이 선반에 닿는다.
 * 폴더는 디자인 파트가 준 PNG 3장(뒤 · 카드 · 앞)을 겹친다. 카드만 움직이고, 앞면이 카드 아랫부분을 가린다.
 * 모션(checkout-chat-empty-motion): 선반 0.45초에 왼쪽부터 그려짐 → 폴더 0.7초에 14px 위에서 내려옴 → 카드 1.17초에 위에서 떨어져 들어감 → 1.62초에 폴더가 2px 눌림.
 * 카드는 아래 18% 를 잘라 폴더 앞면 뒤로 숨는 것처럼 보이게 한다(파일 지시, 그림이 시안 비율과 같아 그대로).
 * ⚠️ C-56 예외: 그림 크기 160 · 140 × 134 · 선반 두께 6 · 선반 자리 110.5 는 시안 그림 값이라 토큰에 없다.
 */
import Image from 'next/image';

import folderBack from '@/features/chat/assets/folder-back.png';
import folderCard from '@/features/chat/assets/folder-card.png';
import folderFront from '@/features/chat/assets/folder-front.png';

export function EmptyFolder() {
  return (
    <div aria-hidden className="relative h-[134px] w-[160px]">
      <div className="absolute inset-y-0 left-[10px] w-[140px] animate-chat-folder [animation-delay:0.7s] motion-reduce:animate-none">
        <div className="relative size-full animate-chat-folder-thud [animation-delay:1.62s] motion-reduce:animate-none">
          <Image src={folderBack} alt="" fill unoptimized />
          <div className="absolute inset-0 [clip-path:inset(-30%_-10%_18%_-10%)]">
            <div className="relative size-full animate-chat-card [animation-delay:1.17s] motion-reduce:animate-none">
              <Image src={folderCard} alt="" fill unoptimized />
            </div>
          </div>
          <Image src={folderFront} alt="" fill unoptimized />
        </div>
      </div>
      <span className="absolute top-[110.5px] left-0 h-[6px] w-full animate-chat-shelf rounded-full bg-primary-500 [animation-delay:0.45s] motion-reduce:animate-none" />
    </div>
  );
}

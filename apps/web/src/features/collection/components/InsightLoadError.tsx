import Image from 'next/image';

import emptyFolder from '@/assets/collection/insight-empty-folder.svg';
import { Button } from '@/components/button/Button';

interface InsightLoadErrorProps {
  onRetry: () => void;
}

/** 인사이트만 불러오지 못했을 때 (INSIGHT-07, 시안 6876:27899). "최근 30일 동안"은 두지 않는다 */
export function InsightLoadError({ onRetry }: InsightLoadErrorProps) {
  return (
    // ⚠️ C-56 예외: 인사이트 자리 높이 180px(시안 5804:26569) · 문구와 버튼 사이 10px · 폴더 오른쪽 26px
    <div className="relative h-[180px] overflow-hidden px-20 pt-12">
      <p role="alert" className="typo-headline-1-bold text-gray-900">
        <span className="block">인사이트를</span>{' '}
        <span className="block">불러오지 못했어요</span>
      </p>
      <Button
        variant="outlined"
        size="small"
        onClick={onRetry}
        className="mt-[10px]"
      >
        다시 불러오기
      </Button>
      <Image
        src={emptyFolder}
        alt=""
        width={150}
        height={88}
        className="absolute right-[26px] bottom-0"
      />
    </div>
  );
}

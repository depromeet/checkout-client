import { AppBar } from '@/components/app-bar/AppBar';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';

interface ImportBatchHeaderProps {
  onBack: () => void;
}

/** 여러 장 담는 중 화면의 머리. 결과 화면에는 시안에 머리가 없어, 화면 틀이 아니라 내용마다 둔다 */
export function ImportBatchHeader({ onBack }: ImportBatchHeaderProps) {
  return (
    <AppBar
      leading={
        <IconButton
          variant="ghost"
          icon={CaretLeftIcon}
          aria-label="뒤로 가기"
          onClick={onBack}
        />
      }
    />
  );
}

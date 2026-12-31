import { cn } from '@/lib/cn';

interface InsightFolderProps {
  /** 자리와 색(`text-*`) — 불러오는 동안에는 같은 모양을 회색으로 그린다 */
  className: string;
}

/** 인사이트 그림 앞을 가리는 폴더 앞판 (시안 5804:26577). 시안대로 아래가 잘린 모양이다 */
export function InsightFolder({ className }: InsightFolderProps) {
  return (
    <svg
      aria-hidden="true"
      width="153"
      height="38"
      viewBox="0 0 153 38"
      className={cn('fill-current', className)}
    >
      <path d="M136 0H0V38H153V14L136 0Z" />
      <circle cx="136" cy="17" r="4" className="fill-white" />
    </svg>
  );
}

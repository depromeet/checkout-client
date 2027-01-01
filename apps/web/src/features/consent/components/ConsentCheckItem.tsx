/**
 * 약관 동의 항목 한 줄 — 체크 상자 · "보기" · 아래 설명. 가입 동의(2981:124238)와 다시 동의(6050:28544)가 같이 쓴다.
 * 줄 위아래 10, 항목 줄 높이 28, 설명은 줄 아래 6 · 왼쪽 28.
 * "보기"는 시안 `Text Action` Size=M 모양이지만 공용 `TextAction` 은 지금 화면에서 실행하는 `<button>` 이라, 이동하는 `Link` 로 직접 그렸다.
 */
import Link from 'next/link';

import { Checkbox } from '@/components/checkbox/Checkbox';

interface ConsentCheckItemProps {
  label: string;
  /** "보기"로 여는 문서 — null 이면 "보기"가 없다 */
  documentHref: string | null;
  description: string | null;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function ConsentCheckItem({
  label,
  documentHref,
  description,
  checked,
  onCheckedChange,
}: ConsentCheckItemProps) {
  return (
    <div className="flex flex-col gap-6 py-10">
      {/* 높이 28 은 최소 높이다 — "[필수] 외부 AI 전송 동의(…)" 는 좁은 폭에서 두 줄이라 고정하면 아래 설명과 겹친다(#214) */}
      <div className="flex min-h-dimension-28 items-center gap-8">
        <Checkbox
          checked={checked}
          onChange={(event) => onCheckedChange(event.target.checked)}
          className="min-w-0 flex-1"
        >
          {label}
        </Checkbox>
        {documentHref !== null && (
          <Link
            href={documentHref}
            aria-label={`${label} 보기`}
            className="shrink-0 px-4 typo-label-1-reading-medium text-gray-400 underline focus-visible:outline-2 focus-visible:outline-gray-900"
          >
            보기
          </Link>
        )}
      </div>
      {description !== null && (
        // ⚠️ C-56 예외: 왼쪽 28(상자 20 + 사이 8) — spacing 토큰에 28 이 없다
        <p className="pl-[28px] typo-label-1-reading-regular text-gray-500">
          {description}
        </p>
      )}
    </div>
  );
}

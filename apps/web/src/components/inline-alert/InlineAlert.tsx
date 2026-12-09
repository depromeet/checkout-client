/**
 * 시안 `Inline Alert`(1팀 파일 Design System 페이지, 세트 2981:21713) — 상세 화면에 남는 오류 · 제한 안내. Toast 나 Dialog 대신 쓴다.
 * 제목(`title`, 시안 Title) · 설명(`children`, 시안 Description — 없으면 그리지 않는다) · 아래 버튼 자리(`action`, 시안 `Retry Action`).
 * ⚠️ C-57 예외: 시안 속성 Cause(Temporary · Restricted · Limit)는 props 로 두지 않는다 — 세 변형은 모양이 같고
 * 기본 문구와 버튼 유무만 달라, 문구는 쓰는 쪽이 `title` · `children` 으로, 버튼은 `action` 으로 넣는다.
 * 쓰는 토큰: 바탕 `gray/0` · 반경 `radius/12` · 안쪽 `spacing/16 · 12` · 글과 버튼 사이 `spacing/12` · 제목과 설명 사이 `spacing/4`,
 * 제목 `Label 2/Bold` · 설명 `Label 2/Regular`, 글자 `gray/600`.
 */
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface InlineAlertProps extends Omit<ComponentProps<'div'>, 'title'> {
  title: ReactNode;
  /** 시안 Title 아래 칸의 버튼 (`RetryAction`) */
  action?: ReactNode;
}

export function InlineAlert({
  title,
  action,
  className,
  children,
  ...props
}: InlineAlertProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-12 rounded-12 bg-gray-0 px-16 py-12 text-gray-600',
        className,
      )}
      {...props}
    >
      <div className="flex flex-col gap-4">
        <p className="typo-label-2-bold">{title}</p>
        {children === undefined ? null : (
          <p className="typo-label-2-regular">{children}</p>
        )}
      </div>
      {action}
    </div>
  );
}

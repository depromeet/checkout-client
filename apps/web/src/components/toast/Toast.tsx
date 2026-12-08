/**
 * 시안 `Toast` (Depromeet19 Design System · 🧩 Components) 를 따른다 — 짧게 띄우는 알림.
 * 시안 속성은 같은 이름의 props 로(C-57): Status → `status`(Default · Positive · Negative — 아이콘 색만 바뀐다),
 * Type → `variant` — HTML `type` 과 겹쳐 이름을 바꿨다. Snackbar 는 오른쪽에 액션 글자(`actionLabel` · `onAction`)가 붙는다.
 * 기본 토스트와 스낵바의 아이콘은 `Icon/info` Fill=True 다. `text`는 북마크 변경 실패 시안의 문구 전용 변형이다.
 * 띄우고 닫는 시간은 시안에 없어 이 컴포넌트는 모양만 그린다.
 * 쓰는 토큰: `toast/radius` · `spacing/16` · `spacing/12` · `spacing/8` · `Shadow/Normal/Medium` · 아이콘 `dimension/20`,
 * 색 `color/inverse-bg` · `color/inverse-text` · `color/inverse-action` · `color/positive` · `color/negative`,
 * 문구 전용 변형은 `color/action` · `color/on-action`.
 */
import type { ReactNode } from 'react';

import { InfoIcon } from '@/components/icons/InfoIcon';
import { cn } from '@/lib/cn';

type ToastStatus = 'default' | 'positive' | 'negative';

interface ToastContentProps {
  /** 아이콘 색을 정한다. 시안 기본값은 Default. */
  status?: ToastStatus;
  children: ReactNode;
  className?: string;
}

type ToastProps = ToastContentProps &
  (
    | {
        /** 시안 기본 변형 Type=Toast */
        variant?: 'toast';
      }
    | {
        variant: 'snackbar';
        /** 오른쪽 액션 글자 — 시안 예 "실행취소" */
        actionLabel: string;
        onAction: () => void;
      }
    | {
        variant: 'text';
        status?: never;
      }
  );

const STATUS_ICON_CLASS: Record<ToastStatus, string> = {
  default: 'text-inverse-text',
  positive: 'text-positive',
  negative: 'text-negative',
};

export function Toast(props: ToastProps) {
  const isText = props.variant === 'text';
  const status = props.status ?? 'default';
  return (
    <div
      role="status"
      className={cn(
        'flex items-center rounded-toast-radius px-16 py-12 shadow-normal-medium',
        isText ? 'bg-action' : 'gap-8 bg-inverse-bg',
        props.className,
      )}
    >
      {!isText && (
        <InfoIcon
          fill
          className={cn(
            'size-dimension-20 shrink-0',
            STATUS_ICON_CLASS[status],
          )}
        />
      )}
      <p
        className={cn(
          'min-w-0 flex-1 typo-body-2-normal-medium',
          isText ? 'text-on-action' : 'text-inverse-text',
        )}
      >
        {props.children}
      </p>
      {props.variant === 'snackbar' && (
        <button
          type="button"
          onClick={props.onAction}
          className="shrink-0 typo-label-1-normal-bold text-inverse-action focus-visible:outline-2 focus-visible:outline-inverse-text"
        >
          {props.actionLabel}
        </button>
      )}
    </div>
  );
}

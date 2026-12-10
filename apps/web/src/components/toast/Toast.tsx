/**
 * 시안 `Toast` (1팀 파일 Design System 페이지) 를 따른다 — 짧게 띄우는 알림.
 * 시안 속성은 같은 이름의 props 로(C-57): Status → `status`(Default · Positive · Negative — 아이콘 색만 바뀐다),
 * Type → `variant` — HTML `type` 과 겹쳐 이름을 바꿨다. Snackbar 는 오른쪽에 액션 글자(`actionLabel` · `onAction`)가 붙는다.
 * 기본 토스트와 스낵바의 아이콘은 `Icon/info` Fill=True 다. 시안 `Icon Swap` 처럼 화면이 `icon` 으로 바꿔 끼울 수 있다(Fill=True 로 그린다).
 * 스낵바는 화면 시안이 아이콘 칸을 끈 경우가 있어(메모 삭제 4005:22089) `icon={null}` 이면 아이콘 없이 그린다.
 * `text`는 북마크 변경 실패 시안의 문구 전용 변형이다.
 * 띄우고 닫는 시간은 시안에 없어 이 컴포넌트는 모양만 그린다.
 * 쓰는 토큰: `radius/12` · `spacing/16` · `spacing/12` · `spacing/8` · `Shadow/Normal/Medium` · 아이콘 `dimension/20`,
 * 색 `gray/900` · `white` · `gray/300` · `foreground/positive/primary` · `primary/500`.
 */
import type { ComponentType, ReactNode } from 'react';

import { InfoIcon } from '@/components/icons/InfoIcon';
import type { FillIconProps } from '@/components/icons/SvgIcon';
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
        /** 시안 `Icon Swap` — 기본은 `Icon/info` */
        icon?: ComponentType<FillIconProps>;
      }
    | {
        variant: 'snackbar';
        /** `null` 이면 아이콘 칸을 끈다 — 시안 인스턴스에서 아이콘을 숨긴 화면 */
        icon?: ComponentType<FillIconProps> | null;
        /** 오른쪽 액션 글자 — 시안 예 "실행취소" */
        actionLabel: string;
        onAction: () => void;
      }
    | {
        variant: 'text';
        status?: never;
        icon?: never;
      }
  );

const STATUS_ICON_CLASS: Record<ToastStatus, string> = {
  default: 'text-white',
  positive: 'text-foreground-positive-primary',
  negative: 'text-primary-500',
};

export function Toast(props: ToastProps) {
  const isText = props.variant === 'text';
  const status = props.status ?? 'default';
  const Icon = props.icon === undefined ? InfoIcon : props.icon;
  return (
    <div
      role="status"
      className={cn(
        'flex items-center rounded-12 bg-gray-900 px-16 py-12 shadow-normal-medium',
        !isText && 'gap-8',
        props.className,
      )}
    >
      {!isText && Icon !== null && (
        <Icon
          fill
          className={cn(
            'size-dimension-20 shrink-0',
            STATUS_ICON_CLASS[status],
          )}
        />
      )}
      <p className="min-w-0 flex-1 typo-body-2-normal-medium text-white">
        {props.children}
      </p>
      {props.variant === 'snackbar' && (
        <button
          type="button"
          onClick={props.onAction}
          className="shrink-0 typo-label-1-normal-bold text-gray-300 focus-visible:outline-2 focus-visible:outline-white"
        >
          {props.actionLabel}
        </button>
      )}
    </div>
  );
}

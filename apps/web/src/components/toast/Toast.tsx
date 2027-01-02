/**
 * 시안 `Toast` (1팀 파일 Design System 페이지) 를 따른다 — 짧게 띄우는 알림.
 * 시안 속성은 같은 이름의 props 로(C-57): Status → `status`(Default · Positive · Negative — 아이콘과 그 색이 바뀐다),
 * Type → `variant` — HTML `type` 과 겹쳐 이름을 바꿨다. Snackbar 는 오른쪽에 액션 버튼(`actionLabel` · `onAction`)이 붙는다.
 * 아이콘은 상태마다 정해져 있다 — Default `Icon/info` · Positive `Icon/check-circle` · Negative `Icon/warning-circle`, 모두 Fill=True.
 * Positive · Negative 는 아이콘 뒤에 흰 원(16)이 있어 안쪽 기호가 희게 보인다. 화면이 다른 아이콘을 써야 하면 `icon` 으로 바꿔 끼운다(Fill=True 로 그린다).
 * 스낵바는 화면 시안이 아이콘 칸을 끈 경우가 있어(메모 삭제 4005:22089) `icon={null}` 이면 아이콘 없이 그린다.
 * `text`는 아이콘 없이 문구만 있는 변형이다 — 없는 저장물에서 돌아온 알림이 쓴다. 북마크 변경 실패는 Negative 다(시안 5804:28015).
 * 이 컴포넌트는 모양만 그린다 — 띄우고 닫는 시간 · 움직임은 `ToastMotion` 이 맡으니 화면에 바로 그리지 않고 감싼다.
 * 쓰는 토큰: `radius/16` · `spacing/16` · `spacing/12` · `spacing/8` · 효과 `Glass/Clear` · 아이콘 `dimension/20` · 버튼 `dimension/36` · `radius/8`,
 * 색 바탕 `white` 85% · 글자 `gray/700` · 아이콘 `gray/200` · `foreground/positive/primary` · `primary/500` · 버튼 `gray/50` · `gray/600`.
 */
import type { ComponentType, ReactNode } from 'react';

import { CheckCircleIcon } from '@/components/icons/CheckCircleIcon';
import { InfoIcon } from '@/components/icons/InfoIcon';
import type { FillIconProps } from '@/components/icons/SvgIcon';
import { WarningCircleIcon } from '@/components/icons/WarningCircleIcon';
import { cn } from '@/lib/cn';

type ToastStatus = 'default' | 'positive' | 'negative';

interface ToastContentProps {
  /** 아이콘과 그 색을 정한다. 시안 기본값은 Default. */
  status?: ToastStatus;
  children: ReactNode;
  className?: string;
}

type ToastProps = ToastContentProps &
  (
    | {
        /** 시안 기본 변형 Type=Toast */
        variant?: 'toast';
        /** 시안 `Icon Swap` — 기본은 상태마다 정해진 아이콘 */
        icon?: ComponentType<FillIconProps>;
      }
    | {
        variant: 'snackbar';
        /** `null` 이면 아이콘 칸을 끈다 — 시안 인스턴스에서 아이콘을 숨긴 화면 */
        icon?: ComponentType<FillIconProps> | null;
        /** 오른쪽 액션 버튼 글자 — 시안 예 "실행취소" */
        actionLabel: string;
        onAction: () => void;
      }
    | {
        variant: 'text';
        status?: never;
        icon?: never;
      }
  );

const STATUS_ICON: Record<ToastStatus, ComponentType<FillIconProps>> = {
  default: InfoIcon,
  positive: CheckCircleIcon,
  negative: WarningCircleIcon,
};

const STATUS_ICON_CLASS: Record<ToastStatus, string> = {
  default: 'text-gray-200',
  positive: 'text-foreground-positive-primary',
  negative: 'text-primary-500',
};

export function Toast(props: ToastProps) {
  const isText = props.variant === 'text';
  const status = props.status ?? 'default';
  const isSnackbar = props.variant === 'snackbar';
  const Icon = props.icon === undefined ? STATUS_ICON[status] : props.icon;
  return (
    <div
      role="status"
      className={cn(
        'flex items-center rounded-16 bg-white/85 pl-16 shadow-glass-clear backdrop-blur-glass-clear',
        // ⚠️ C-56 예외: 바탕 불투명도 85% 와 스낵바 높이 54 는 토큰이 없다(시안 353×54 — 버튼 36 을 가운데 두고 위아래 9). 글이 길어 줄이 늘면 따라 늘어난다
        isSnackbar ? 'min-h-[54px] py-8 pr-12' : 'py-16 pr-16',
        !isText && 'gap-8',
        props.className,
      )}
    >
      {!isText && Icon !== null && (
        <span className="relative flex size-dimension-20 shrink-0 items-center justify-center">
          {status !== 'default' && (
            <span className="absolute size-dimension-16 rounded-full bg-white" />
          )}
          <Icon
            fill
            className={cn(
              'relative size-dimension-20',
              STATUS_ICON_CLASS[status],
            )}
          />
        </span>
      )}
      <p className="min-w-0 flex-1 typo-body-2-normal-medium text-gray-700">
        {props.children}
      </p>
      {props.variant === 'snackbar' && (
        <button
          type="button"
          onClick={props.onAction}
          className="flex h-dimension-36 shrink-0 items-center rounded-8 bg-gray-50 px-12 typo-label-1-normal-bold text-gray-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
        >
          {props.actionLabel}
        </button>
      )}
    </div>
  );
}

'use client';

/**
 * 시안 `Bottom Sheet` (1팀 파일 Design System 페이지) 를 따른다 — 화면 아래에 붙는 모달 판.
 * 시안에 변형 속성이 없고, 설명의 "핸들 · 헤더(타이틀+닫기) · 콘텐츠(Slot 교체) · 푸터(CTA) 각각 on-off" 를 이렇게 옮겼다:
 * - 핸들 → `handle`(36×4 `gray/200` · 위아래 `spacing/8`)
 * - 헤더 → `title` 을 주면 켜진다. 제목 `Heading 2/Bold` + 닫기 `IconButton` Ghost · Medium(`Icon/x`) — 닫기 이름은 시안에 글자가 없어 `closeLabel` 로 받는다.
 *   헤더가 없으면 시트 이름을 `aria-label` 로 준다.
 * - 콘텐츠 → children(좌우 `spacing/20` · 위아래 `spacing/8`). 넣지 않으면 꺼진 것(C-59)
 * - 푸터 → `footer` 슬롯 — 시안은 `Cta` 를 넣는다
 * 휴대폰보다 넓은 화면(sm 이상)에서는 시안 화면 폭을 넘지 않고 가운데. 뒤 딤은 `gray-900` 52%.
 * 열림은 부모가 `open` · `onOpenChange` 로 쥔다(C-22). 모달 · Esc · 포커스 가두기는 `useModalDialog`(네이티브 `<dialog>`).
 * `closeOnBackdropClick` 을 켜면 시트 바깥(딤)을 눌러도 닫힌다 — 기본은 꺼짐(확인 시트처럼 실수로 닫히면 안 되는 곳이 있다).
 * 쓰는 토큰: 위 모서리 `radius/12` · 바탕 `white` · 그림자 `Shadow/Spread/Medium` · 헤더 높이 `dimension/56` · 좌 `spacing/20` 우 `spacing/12`.
 */
import { type MouseEvent, type ReactNode, useId, useRef } from 'react';

import { useModalDialog } from '@/components/dialog/useModalDialog';
import { IconButton } from '@/components/icon-button/IconButton';
import { XIcon } from '@/components/icons/XIcon';
import { cn } from '@/lib/cn';

interface BottomSheetBaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 시안 핸들 on-off */
  handle: boolean;
  /** 시안 푸터 자리 — `Cta` 를 넣는다 */
  footer?: ReactNode;
  /** 시안 콘텐츠 자리 */
  children?: ReactNode;
  /** 시트 바깥(딤)을 누르면 닫을까 — 기본은 닫지 않는다 */
  closeOnBackdropClick?: boolean;
  /** 밖에서 자리를 잡을 때만 (C-60) */
  className?: string;
}

interface BottomSheetWithHeaderProps extends BottomSheetBaseProps {
  /** 헤더 제목 — 시트 이름이 된다 */
  title: ReactNode;
  /** 헤더 닫기 버튼 이름 (C-42) — 헤더가 켜졌는지도 이것으로 가른다 */
  closeLabel: string;
  'aria-label'?: undefined;
}

interface BottomSheetWithoutHeaderProps extends BottomSheetBaseProps {
  title?: undefined;
  closeLabel?: undefined;
  /** 헤더가 없을 때 화면 낭독기가 읽을 시트 이름 */
  'aria-label': string;
}

export type BottomSheetProps =
  BottomSheetWithHeaderProps | BottomSheetWithoutHeaderProps;

export function BottomSheet({
  open,
  onOpenChange,
  handle,
  title,
  closeLabel,
  'aria-label': ariaLabel,
  footer,
  children,
  closeOnBackdropClick = false,
  className,
}: BottomSheetProps) {
  const { ref, handleCancel, handleClose } = useModalDialog(open, onOpenChange);
  const titleId = useId();

  // 누르기를 시작한 곳이 딤이었나 — 입력 칸 글자를 끌어 선택하다 딤에서 떼도 dialog 에 바깥 좌표 click 이 와서, 시작한 곳까지 본다
  const pressedOnBackdrop = useRef(false);

  const handleBackdropMouseDown = (event: MouseEvent<HTMLDialogElement>) => {
    pressedOnBackdrop.current = isOnBackdrop(event);
  };

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    const pressed = pressedOnBackdrop.current;
    pressedOnBackdrop.current = false;
    if (closeOnBackdropClick && pressed && isOnBackdrop(event)) {
      onOpenChange(false);
    }
  };

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- 딤 누르기 닫기는 키보드에서 Esc(cancel)가 같은 일을 한다
    <dialog
      ref={ref}
      aria-label={ariaLabel}
      aria-labelledby={closeLabel === undefined ? undefined : titleId}
      onCancel={handleCancel}
      onClose={handleClose}
      onMouseDown={handleBackdropMouseDown}
      onClick={handleBackdropClick}
      className={cn(
        // 휴대폰(sm 아래)은 폭 전체, 그보다 넓은 화면에서만 시안 화면 폭으로 묶는다
        // ⚠️ C-56 예외: 최대 폭 375(시안 화면 폭) 은 크기 토큰에 없어 시안 값 그대로 쓴다
        'mx-auto mt-auto mb-0 w-full max-w-none rounded-t-12 bg-white shadow-spread-medium backdrop:bg-gray-900/52 sm:max-w-[375px]',
        className,
      )}
    >
      {handle && (
        <div className="flex justify-center py-8">
          <span className="h-4 w-dimension-36 rounded-full bg-gray-200" />
        </div>
      )}
      {closeLabel !== undefined && (
        <div className="flex h-dimension-56 items-center pr-12 pl-20">
          <h2
            id={titleId}
            className="min-w-0 flex-1 typo-heading-2-bold text-gray-900"
          >
            {title}
          </h2>
          <IconButton
            variant="ghost"
            size="medium"
            icon={XIcon}
            aria-label={closeLabel}
            onClick={() => onOpenChange(false)}
          />
        </div>
      )}
      {children !== undefined && <div className="px-20 py-8">{children}</div>}
      {footer}
    </dialog>
  );
}

/** 모달 dialog 의 딤(::backdrop)을 누르면 dialog 자신이 눌린 것으로 온다 — 그중 시트 사각형 밖을 누른 것만 딤으로 본다 */
function isOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const box = event.currentTarget.getBoundingClientRect();
  const inside =
    event.clientX >= box.left &&
    event.clientX <= box.right &&
    event.clientY >= box.top &&
    event.clientY <= box.bottom;
  return !inside;
}

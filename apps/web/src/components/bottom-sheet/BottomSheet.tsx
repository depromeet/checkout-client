'use client';

/**
 * 시안 `Bottom Sheet` (1팀 파일 Design System 페이지) 를 따른다 — 화면 아래에 띄우는 모달 판.
 * 시안에 변형 속성이 없고, 설명의 "핸들 · 헤더(타이틀+닫기) · 콘텐츠(Slot 교체) · 푸터(CTA) 각각 on-off" 를 이렇게 옮겼다:
 * - 핸들 → `handle`(36×4 `gray/150` · 위 `spacing/10` · 아래 `spacing/14`)
 * - 헤더 → `title` 을 주면 켜진다. 제목 `Heading 2/Bold` + 닫기 `IconButton` Ghost · Medium(`Icon/x`) — 닫기 이름은 시안에 글자가 없어 `closeLabel` 로 받는다.
 *   헤더가 없으면 시트 이름을 `aria-label` 로 준다.
 * - 콘텐츠 → children(좌우 `spacing/20` · 위아래 `spacing/8`). 넣지 않으면 꺼진 것(C-59)
 * - 푸터 → `footer` 슬롯 — 시안은 `Cta` 를 넣는다
 * 앱 화면 칸(루트 레이아웃 `max-w-md`) 안에서 좌우를 `spacing/10` 씩 띄워 가운데 둔다(#295). 뒤 딤은 `black` 20%.
 * 아래는 기기 안전 영역만큼 띄운다(시안 34) — 시트가 비우므로 안쪽 내용은 안전 영역을 또 비우지 않는다. 안전 영역이 없는 기기는 좌우와 같은 10.
 * 열림은 부모가 `open` · `onOpenChange` 로 쥔다(C-22). 모달 · Esc · 포커스 가두기는 `useModalDialog`(네이티브 `<dialog>`).
 * `closeOnBackdropClick` 을 켜면 시트 바깥(딤)을 눌러도 닫힌다 — 기본은 꺼짐(확인 시트처럼 실수로 닫히면 안 되는 곳이 있다).
 * 쓰는 토큰: 모서리 `radius/24` · 바탕 `white` · 헤더 높이 `dimension/56` · 좌 `spacing/20` 우 `spacing/12`.
 * 모션(`bottom-sheet/utils.ts`, 시안 설명): 열면 아래에서 올라오고 닫으면 내려가며, 딤도 같은 시간에 나타나고 사라진다.
 * 손잡이 · 헤더를 잡고 아래로 끌면 손가락을 따라 내려가고, 놓을 때 30% 넘게 내렸거나 빠르게 쓸었으면 닫고 아니면 제자리로 돌아간다.
 */
import { type MouseEvent, type ReactNode, useId, useRef } from 'react';

import { useSheetDrag } from '@/components/bottom-sheet/useSheetDrag';
import {
  canAnimateSheet,
  SHEET_CLOSE_MOTION,
  SHEET_OPEN_MOTION,
  SHEET_SETTLE_MOTION,
  shouldSettleAway,
} from '@/components/bottom-sheet/utils';
import {
  type ModalDialogMotion,
  useModalDialog,
} from '@/components/dialog/useModalDialog';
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
  const { ref, handleCancel, handleClose } = useModalDialog(
    open,
    onOpenChange,
    SHEET_DIALOG_MOTION,
  );
  const titleId = useId();
  // 끌기를 시작할 때 잰 시트 높이 — 닫힘까지의 거리다
  const dragRange = useRef(0);

  const { dragHandlers } = useSheetDrag({
    onDragStart: () => {
      const sheet = ref.current;
      // 닫히는 중인 시트는 끌지 않는다 — 닫기 모션을 멈추면 부모는 닫았는데 시트가 열린 채 남는다
      if (!sheet || sheet.matches('[data-modal-closing]')) return false;
      for (const animation of sheet.getAnimations()) animation.cancel();
      dragRange.current = sheet.getBoundingClientRect().height;
      return true;
    },
    onDragMove: (deltaY) => {
      const sheet = ref.current;
      if (!sheet) return;
      // 위로는 열린 자리를 넘지 않는다
      sheet.style.transform = `translateY(${Math.max(0, deltaY)}px)`;
    },
    onDragEnd: handleDragEnd,
  });

  function handleDragEnd(deltaY: number, velocityY: number) {
    const sheet = ref.current;
    if (!sheet) return;
    const dismiss = shouldSettleAway({
      moved: Math.max(0, deltaY),
      range: dragRange.current,
      velocity: velocityY,
    });
    if (!dismiss) {
      settleSheet(sheet);
      return;
    }
    // 끈 자리에서 닫기 모션이 이어 간다(SHEET_DIALOG_MOTION.exit 가 끈 자리를 가져간다)
    onOpenChange(false);
    // 부모가 닫지 않았으면(닫기를 막는 시트) 끈 자리가 남는다 — 다음 그림에서 보고 제자리로 돌린다
    requestAnimationFrame(() => {
      if (sheet.style.transform !== '') settleSheet(sheet);
    });
  }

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
      // 첫 포커스를 받는 자리(SHEET_DIALOG_MOTION.enter) — Tab 순서에는 넣지 않는다
      tabIndex={-1}
      className={cn(
        // 폭은 앱 화면 칸(`app/layout.tsx` 의 `max-w-md` = 448)에서 좌우 10 씩 뺀 값 — 넓은 창에서도 칸을 넘지 않는다(#295)
        // ⚠️ C-56 예외: 이 폭 계산과 아래 안전 영역(기기 값, 없으면 10)은 토큰이 없다
        // 시트 자체의 포커스 테두리는 그리지 않는다 — 누르는 것이 아니라 첫 포커스 자리이고, 안의 버튼 · 입력칸은 각자 focus-visible 테두리를 그린다(C-43)
        'mx-auto mt-auto mb-[max(10px,env(safe-area-inset-bottom))] w-[calc(100%-20px)] max-w-[428px] rounded-24 bg-white outline-none backdrop:bg-black/20 in-data-keyboard-open:mb-10',
        className,
      )}
    >
      {/* 끄는 자리 — 손잡이와 헤더. 브라우저가 끌기를 스크롤로 가져가지 않게 touch-none */}
      <div {...dragHandlers} className="touch-none">
        {handle && (
          <div className="flex justify-center pt-10 pb-14">
            <span className="h-4 w-dimension-36 rounded-full bg-gray-150" />
          </div>
        )}
        {closeLabel !== undefined && (
          <div className="flex h-dimension-56 items-center pr-12 pl-20">
            <h2
              id={titleId}
              className="min-w-0 flex-1 typo-heading-2-bold text-gray-850"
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
      </div>
      {children !== undefined && <div className="px-20 py-8">{children}</div>}
      {footer}
    </dialog>
  );
}

/** 끈 자리에서 열린 자리로 돌려놓는다 */
function settleSheet(sheet: HTMLDialogElement) {
  const from = takeDragOffset(sheet);
  if (!canAnimateSheet(sheet)) return;
  sheet.animate(
    [{ transform: from }, { transform: 'translateY(0)' }],
    SHEET_SETTLE_MOTION,
  );
}

/** 끄는 동안 붙인 자리(인라인 transform)를 떼어 돌려준다 — 모션이 그 자리에서 이어 가게 */
function takeDragOffset(sheet: HTMLDialogElement) {
  const offset = sheet.style.transform;
  sheet.style.transform = '';
  return offset === '' ? 'translateY(0)' : offset;
}

/** 화면 밖으로 다 내려간 자리 — 시트가 아래에서 떠 있어 제 높이에 그 틈을 더한다 */
function hiddenTransform(sheet: HTMLDialogElement) {
  return `translateY(calc(100% + ${getComputedStyle(sheet).marginBottom}))`;
}

/** 딤(::backdrop)도 시트와 같은 시간에 — 이 모션을 못 하는 브라우저는 딤만 바로 바뀐다 */
function animateBackdrop(
  sheet: HTMLDialogElement,
  opacity: [number, number],
  timing: { duration: number; easing: string },
) {
  try {
    sheet.animate([{ opacity: opacity[0] }, { opacity: opacity[1] }], {
      ...timing,
      pseudoElement: '::backdrop',
    });
  } catch {
    // ::backdrop 모션을 못 하는 브라우저 — 시트만 움직인다
  }
}

const SHEET_DIALOG_MOTION: ModalDialogMotion = {
  enter: (sheet) => {
    // 첫 포커스는 시트 자체로 — showModal 은 첫 버튼(헤더 [닫기])에 포커스를 주고, 사파리는 탭으로 열어도 거기에 포커스 테두리를 그린다.
    // 화면 낭독기는 시트 이름부터 읽고, 키보드는 Tab 한 번에 [닫기]로 간다
    sheet.focus({ preventScroll: true });
    if (!canAnimateSheet(sheet)) return;
    sheet.animate(
      [{ transform: hiddenTransform(sheet) }, { transform: 'translateY(0)' }],
      SHEET_OPEN_MOTION,
    );
    animateBackdrop(sheet, [0, 1], SHEET_OPEN_MOTION);
  },
  exit: (sheet) => {
    const from = takeDragOffset(sheet);
    if (!canAnimateSheet(sheet)) return null;
    animateBackdrop(sheet, [1, 0], SHEET_CLOSE_MOTION);
    // 끝 모습(내려간 자리)을 붙잡아 두어 닫히기 전 한 그림 동안 제자리로 튀지 않게 한다 — 닫은 뒤 useModalDialog 가 지운다
    return sheet.animate(
      [{ transform: from }, { transform: hiddenTransform(sheet) }],
      { ...SHEET_CLOSE_MOTION, fill: 'forwards' },
    );
  },
};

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

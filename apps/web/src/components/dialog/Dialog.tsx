'use client';

/**
 * 시안 `Dialog` (1팀 파일 Design System 페이지) 를 따른다 — 화면 가운데 확인 창.
 * 시안 속성은 같은 이름의 props 로(C-57):
 * - Type → `variant` — HTML `type` 속성과 겹쳐 이름을 바꿨다. Single · Double(버튼을 한 줄에 같은 폭) · Vertical(위아래로 쌓기)
 * - Align → `align` — Left · Center(제목 · 설명 가운데)
 * - Tone → `tone` — Default · Negative. 여백이 다르다(Negative 는 아래 12 · 칸 사이 20, Default 는 20 · 24).
 *   버튼 색은 `actions` 에 넣는 `Button` 의 variant 로 고른다 —
 *   Default 는 Primary(Double 은 Secondary · Primary, Vertical 은 Primary · Text), Negative 는 Negative(+ Text)
 *   Negative 의 Single · Double 은 버튼을 늘리지 않고 글자 폭으로 둔다 — Left 는 오른쪽에 붙이고, Center 는 Single 만 가운데(Double 은 반반)
 * 시안 "타이틀/설명 on-off" 는 `title` · 본문(`children`, 시안 "설명")을 넣지 않으면 꺼진다. 제목이 없으면 창 이름을 `aria-label` 로 준다.
 * 본문은 창 설명(`aria-describedby`)으로 읽힌다. 시안 "콘텐츠 Slot on-off" 는 그려진 변형이 없어 자리 이름 슬롯 `content` 만 둔다 —
 * 글 칸과 버튼 칸 사이에 놓는다(C-59 — 본문은 `children`, 자리가 정해진 것만 슬롯).
 * 휴대폰은 화면 좌우 32(시안 375 화면에 폭 311), 넓은 화면(sm 이상)은 폭 311 을 넘지 않고 가운데. 뒤 딤은 `gray-900` 52% 에 투명도 43.
 * 열림은 부모가 `open` · `onOpenChange` 로 쥔다(C-22). 모달 · Esc · 포커스 가두기는 `useModalDialog`(네이티브 `<dialog>`).
 * 쓰는 토큰: 반경 `radius/12` · 바탕 `white` · 그림자 `Shadow/Spread/Medium` · 안쪽 `spacing/24 · 20`(Negative 아래 `spacing/12`) · 칸 사이 `spacing/24`(Negative `spacing/20`),
 * 글 사이 `spacing/8` · 제목 `Headline 1/Bold` `gray/900` · 설명 `Body 2 Normal/Regular` `gray/500` · 버튼 사이 `spacing/8`.
 */
import { type ReactNode, useId } from 'react';

import { useModalDialog } from '@/components/dialog/useModalDialog';
import { cn } from '@/lib/cn';

export type DialogVariant = 'single' | 'double' | 'vertical';
export type DialogAlign = 'left' | 'center';
export type DialogTone = 'default' | 'negative';

interface DialogBaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 시안 기본 변형 Tone=Default */
  tone?: DialogTone;
  /** 시안 기본 변형 Type=Single */
  variant?: DialogVariant;
  /** 시안 기본 변형 Align=Left */
  align?: DialogAlign;
  /** 본문(시안 "설명") — 제목 아래에 놓이고 창 설명(`aria-describedby`)이 된다 */
  children?: ReactNode;
  /** 시안 "콘텐츠 Slot" — 글 칸과 버튼 칸 사이 */
  content?: ReactNode;
  /** 버튼 칸 — `Button` Medium 을 넣는다 */
  actions: ReactNode;
  /** 밖에서 자리를 잡을 때만 (C-60) */
  className?: string;
}

interface DialogWithTitleProps extends DialogBaseProps {
  /** 제목 — 창 이름이 된다 */
  title: ReactNode;
  /** 열 때 제목을 먼저 읽고 다음 Tab 으로 첫 버튼에 들어간다. */
  initialFocus?: 'title';
  'aria-label'?: undefined;
}

interface DialogWithoutTitleProps extends DialogBaseProps {
  title?: undefined;
  initialFocus?: undefined;
  /** 제목이 없을 때 화면 낭독기가 읽을 창 이름 */
  'aria-label': string;
}

export type DialogProps = DialogWithTitleProps | DialogWithoutTitleProps;

// Single · Double 은 한 줄에 같은 폭으로 늘린다 — 둘은 버튼 수만 다르다
const VARIANT_CLASS: Record<DialogVariant, string> = {
  single: '*:flex-1',
  double: '*:flex-1',
  vertical: 'flex-col',
};

const TONE_CLASS: Record<DialogTone, string> = {
  default: 'gap-24 pb-20',
  negative: 'gap-20 pb-12',
};

const ALIGN_CLASS: Record<DialogAlign, string> = {
  left: 'text-left',
  center: 'text-center',
};

/** 버튼 칸 배치 — 시안 Tone=Negative 의 Single · Double 만 버튼이 글자 폭이다(Left 는 오른쪽, Single · Center 는 가운데) */
function actionsClass(
  tone: DialogTone,
  variant: DialogVariant,
  align: DialogAlign,
) {
  if (tone === 'negative' && variant !== 'vertical') {
    if (align === 'left') return 'justify-end';
    if (variant === 'single') return 'justify-center';
  }
  return VARIANT_CLASS[variant];
}

// React 의 autoFocus 는 제목에 적용되지 않는다. 네이티브 showModal() 이 읽을 속성을 단다.
function setTitleAutofocus(heading: HTMLHeadingElement | null) {
  if (!heading) return;
  heading.autofocus = true;
  return () => {
    heading.autofocus = false;
  };
}

export function Dialog({
  open,
  onOpenChange,
  tone = 'default',
  variant = 'single',
  align = 'left',
  title,
  initialFocus,
  'aria-label': ariaLabel,
  children,
  content,
  actions,
  className,
}: DialogProps) {
  const { ref, handleCancel, handleClose } = useModalDialog(open, onOpenChange);
  const titleId = useId();
  const descriptionId = useId();
  const hasTitle = title !== undefined;
  const hasDescription = children !== undefined;
  const focusTitle = initialFocus === 'title';

  return (
    <dialog
      ref={ref}
      aria-label={ariaLabel}
      aria-labelledby={hasTitle ? titleId : undefined}
      aria-describedby={hasDescription ? descriptionId : undefined}
      onCancel={handleCancel}
      onClose={handleClose}
      className={cn(
        // 휴대폰(sm 아래)은 폭에 맞춰 늘고, 그보다 넓은 화면에서만 시안 폭으로 묶는다
        // ⚠️ C-56 예외: 최대 폭 311(시안 대화창 폭) 은 크기 토큰에 없어 시안 값 그대로 쓴다
        'inset-x-32 mx-auto my-auto w-auto max-w-none rounded-12 bg-white shadow-spread-medium backdrop:bg-gray-900/52 backdrop:opacity-43 sm:max-w-[311px]',
        className,
      )}
    >
      {/* 닫힌 dialog 를 브라우저가 숨기도록(display) dialog 에는 flex 를 걸지 않고 안쪽에서 쌓는다 */}
      <div className={cn('flex flex-col px-20 pt-24', TONE_CLASS[tone])}>
        {(hasTitle || hasDescription) && (
          <div className={cn('flex flex-col gap-8', ALIGN_CLASS[align])}>
            {hasTitle && (
              <h2
                id={titleId}
                ref={focusTitle ? setTitleAutofocus : undefined}
                tabIndex={focusTitle ? -1 : undefined}
                className={cn(
                  'typo-headline-1-bold text-gray-900',
                  focusTitle && 'outline-none',
                )}
              >
                {title}
              </h2>
            )}
            {hasDescription && (
              // 본문에 줄 나눔 · 목록이 올 수 있어 p 가 아니라 div 로 담는다
              <div
                id={descriptionId}
                className="typo-body-2-normal-regular text-gray-500"
              >
                {children}
              </div>
            )}
          </div>
        )}
        {content}
        <div className={cn('flex gap-8', actionsClass(tone, variant, align))}>
          {actions}
        </div>
      </div>
    </dialog>
  );
}

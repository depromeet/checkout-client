/**
 * 시안 `List Cell` (Depromeet19 Design System · 🧩 Components) 을 따른다 — 목록 한 줄.
 * 시안 속성은 같은 이름의 props 로(C-57): Trailing → `trailing` — Chevron(오른쪽 `Icon/caret-right` 20) · Switch(`Switch` Medium) · None.
 * 줄이 하는 일에 따라 요소가 갈린다: `href` 가 있으면 링크, 없으면 버튼, Switch 는 줄 전체가 스위치의 `<label>` 이고 남은 props 는 스위치 입력으로 간다(C-58).
 * State 는 props 가 아니라 브라우저 상태로: Pressed → `active:`(바탕 `color/fill-pressed`), Disabled → `disabled`(글자 · 꺾쇠 `color/disabled-fg`). 링크는 꺼지지 않는다.
 * 글자는 children(C-59). 시안 설명의 "앞 아이콘 · 보조 설명" 은 그려진 변형이 없어 `leading` · `description` 슬롯만 두고,
 * "값 텍스트 · 구분선" 은 아직 두지 않았다.
 * 쓰는 토큰: 좌우 `list-cell/padding-x` · 위아래 `spacing/12` · 사이 `spacing/12` · 글자 줄 사이 `spacing/2`,
 * 바탕 `color/bg` · 글자 `color/text-strong` + `Body 1 Normal/Regular` · 꺾쇠 `color/text-assistive`.
 */
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { Switch } from '@/components/switch/Switch';
import { cn } from '@/lib/cn';

export type ListCellTrailing = 'chevron' | 'switch' | 'none';

interface ListCellSlots {
  /** 글자 앞 꾸밈 — 시안 "앞 아이콘" 자리 */
  leading?: ReactNode;
  /** 글자 아래 줄 — 시안 "보조 설명" 자리 */
  description?: ReactNode;
}

interface ListCellLinkProps extends ComponentProps<typeof Link>, ListCellSlots {
  trailing: Exclude<ListCellTrailing, 'switch'>;
}

interface ListCellButtonProps extends ComponentProps<'button'>, ListCellSlots {
  trailing: Exclude<ListCellTrailing, 'switch'>;
  href?: undefined;
}

interface ListCellSwitchProps
  extends
    Omit<ComponentProps<'input'>, 'type' | 'size' | 'role' | 'children'>,
    ListCellSlots {
  trailing: 'switch';
  children: ReactNode;
}

export type ListCellProps =
  ListCellLinkProps | ListCellButtonProps | ListCellSwitchProps;

const BASE_CLASS =
  'group flex w-full items-center gap-12 bg-bg px-list-cell-padding-x py-12 text-left typo-body-1-normal-regular text-text-strong focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-text-strong';

interface ListCellContentProps extends ListCellSlots {
  children: ReactNode;
  hasChevron: boolean;
}

function ListCellContent({
  leading,
  description,
  children,
  hasChevron,
}: ListCellContentProps) {
  return (
    <>
      {leading}
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        <span>{children}</span>
        {description}
      </span>
      {hasChevron && (
        <CaretRightIcon className="size-dimension-20 shrink-0 text-text-assistive group-disabled:text-disabled-fg" />
      )}
    </>
  );
}

export function ListCell(props: ListCellProps) {
  if (props.trailing === 'switch') {
    // `trailing` 은 갈래를 고르는 데만 쓰고 input 에 넘기지 않는다
    const {
      leading,
      description,
      children,
      className,
      trailing: _trailing,
      ...input
    } = props;
    return (
      <label
        className={cn(
          BASE_CLASS,
          'has-enabled:active:bg-fill-pressed has-disabled:text-disabled-fg',
          className,
        )}
      >
        <ListCellContent
          leading={leading}
          description={description}
          hasChevron={false}
        >
          {children}
        </ListCellContent>
        <Switch size="medium" {...input} />
      </label>
    );
  }

  if (props.href !== undefined) {
    const { leading, description, children, className, trailing, ...link } =
      props;
    return (
      <Link
        className={cn(BASE_CLASS, 'active:bg-fill-pressed', className)}
        {...link}
      >
        <ListCellContent
          leading={leading}
          description={description}
          hasChevron={trailing === 'chevron'}
        >
          {children}
        </ListCellContent>
      </Link>
    );
  }

  const {
    leading,
    description,
    children,
    className,
    trailing,
    type = 'button',
    ...button
  } = props;
  return (
    <button
      type={type}
      className={cn(
        BASE_CLASS,
        'enabled:active:bg-fill-pressed disabled:text-disabled-fg',
        className,
      )}
      {...button}
    >
      <ListCellContent
        leading={leading}
        description={description}
        hasChevron={trailing === 'chevron'}
      >
        {children}
      </ListCellContent>
    </button>
  );
}

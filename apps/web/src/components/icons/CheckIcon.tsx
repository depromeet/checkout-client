import { type IconProps, SvgIcon } from '@/components/icons/SvgIcon';

interface CheckIconProps extends IconProps {
  /** 시안 `Icon/check` 의 Bold — 기본은 Bold=False */
  bold?: boolean;
}

/** 시안 `Icon/check` — Bold=True 는 `bold`. 두 모양은 시안에서 내보낸 크기(24 · 16)가 달라 viewBox 도 다르다 */
export function CheckIcon({ bold = false, className }: CheckIconProps) {
  return bold ? (
    <SvgIcon viewBox="0 0 16 16" className={className}>
      <path d="M12.7442 3.41205C13.0697 3.08661 13.5972 3.08661 13.9226 3.41205C14.248 3.73749 14.248 4.26502 13.9226 4.59043L6.58928 11.9238C6.26387 12.2492 5.73634 12.2491 5.4109 11.9238L2.07757 8.59043C1.75213 8.265 1.75214 7.73748 2.07757 7.41205C2.403 7.08661 2.93051 7.08661 3.25595 7.41205L6.00009 10.1562L12.7442 3.41205Z" />
    </SvgIcon>
  ) : (
    <SvgIcon viewBox="0 0 24 24" className={className}>
      <path d="M19.293 5.29295C19.6835 4.90243 20.3165 4.90243 20.707 5.29295C21.0975 5.68348 21.0975 6.31649 20.707 6.70702L9.70702 17.707C9.31649 18.0975 8.68348 18.0975 8.29295 17.707L3.29295 12.707C2.90243 12.3165 2.90243 11.6835 3.29295 11.293C3.68348 10.9024 4.31649 10.9024 4.70702 11.293L8.99999 15.5859L19.293 5.29295Z" />
    </SvgIcon>
  );
}

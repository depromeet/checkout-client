import { type IconProps, SvgIcon } from '@/components/icons/SvgIcon';

/** 시안 `icon/refresh` — [다시 불러오기]. 선으로 그린 아이콘이라 칠하지 않고 글자색 선으로 긋는다 */
export function RefreshIcon({ className }: IconProps) {
  return (
    <SvgIcon viewBox="0 0 18 18" className={className}>
      <path
        d="M15 9C14.9851 10.3872 14.4899 11.7264 13.5987 12.7896C12.7075 13.8529 11.4754 14.5744 10.1122 14.8315C8.74888 15.0885 7.33863 14.8653 6.12145 14.1996C4.90427 13.5339 3.95537 12.4671 3.43625 11.1806C2.91712 9.89403 2.85986 8.46737 3.27421 7.14338C3.68855 5.81939 4.5489 4.6799 5.70881 3.91883C6.86873 3.15777 8.25654 2.82217 9.63604 2.96916C11.0155 3.11614 12.3015 3.73662 13.275 4.725M15 3V6H12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </SvgIcon>
  );
}

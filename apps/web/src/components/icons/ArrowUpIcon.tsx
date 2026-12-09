import { type IconProps, SvgIcon } from '@/components/icons/SvgIcon';

/** 시안 `Icon/arrow-up` */
export function ArrowUpIcon({ className }: IconProps) {
  return (
    <SvgIcon viewBox="0 0 24 24" className={className}>
      <path d="M11 19V7.41406L5.70708 12.707C5.31655 13.0976 4.68354 13.0976 4.29302 12.707C3.90249 12.3165 3.90249 11.6835 4.29302 11.293L11.293 4.29296L11.3692 4.2246C11.762 3.90425 12.341 3.92685 12.7071 4.29296L19.7071 11.293C20.0976 11.6835 20.0976 12.3165 19.7071 12.707C19.3166 13.0976 18.6835 13.0976 18.293 12.707L13 7.41406V19C13 19.5523 12.5523 20 12 20C11.4478 20 11 19.5523 11 19Z" />
    </SvgIcon>
  );
}

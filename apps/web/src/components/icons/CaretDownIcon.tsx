import { type IconProps, SvgIcon } from '@/components/icons/SvgIcon';

/** 시안 `Icon/caret-down` */
export function CaretDownIcon({ className }: IconProps) {
  return (
    <SvgIcon viewBox="0 0 24 24" className={className}>
      <path d="M17.293 8.29297C17.6835 7.90245 18.3165 7.90245 18.707 8.29297C19.0975 8.68349 19.0975 9.31651 18.707 9.70703L12.707 15.707C12.3165 16.0976 11.6835 16.0976 11.293 15.707L5.29295 9.70703C4.90243 9.31651 4.90243 8.68349 5.29295 8.29297C5.68348 7.90245 6.31649 7.90245 6.70702 8.29297L12 13.5859L17.293 8.29297Z" />
    </SvgIcon>
  );
}

import type { ComponentType } from 'react';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ArchiveIcon } from '@/components/icons/ArchiveIcon';
import { ArrowDownIcon } from '@/components/icons/ArrowDownIcon';
import { ArrowSquareOutIcon } from '@/components/icons/ArrowSquareOutIcon';
import { ArrowUpIcon } from '@/components/icons/ArrowUpIcon';
import { ArrowUpRightIcon } from '@/components/icons/ArrowUpRightIcon';
import { BellIcon } from '@/components/icons/BellIcon';
import { BookmarkSimpleIcon } from '@/components/icons/BookmarkSimpleIcon';
import { CalendarBlankIcon } from '@/components/icons/CalendarBlankIcon';
import { CameraIcon } from '@/components/icons/CameraIcon';
import { CaretDownIcon } from '@/components/icons/CaretDownIcon';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { ChatCircleIcon } from '@/components/icons/ChatCircleIcon';
import { CheckCircleIcon } from '@/components/icons/CheckCircleIcon';
import { CheckIcon } from '@/components/icons/CheckIcon';
import { ClockIcon } from '@/components/icons/ClockIcon';
import { CopyIcon } from '@/components/icons/CopyIcon';
import { DotsThreeIcon } from '@/components/icons/DotsThreeIcon';
import { DownloadSimpleIcon } from '@/components/icons/DownloadSimpleIcon';
import { EyeIcon } from '@/components/icons/EyeIcon';
import { EyeSlashIcon } from '@/components/icons/EyeSlashIcon';
import { FolderSimpleIcon } from '@/components/icons/FolderSimpleIcon';
import { FunnelSimpleIcon } from '@/components/icons/FunnelSimpleIcon';
import { GearSixIcon } from '@/components/icons/GearSixIcon';
import { GlobeIcon } from '@/components/icons/GlobeIcon';
import { HeartIcon } from '@/components/icons/HeartIcon';
import { HouseIcon } from '@/components/icons/HouseIcon';
import { ImageIcon } from '@/components/icons/ImageIcon';
import { InfoIcon } from '@/components/icons/InfoIcon';
import { LinkSimpleIcon } from '@/components/icons/LinkSimpleIcon';
import { ListIcon } from '@/components/icons/ListIcon';
import { MagnifyingGlassIcon } from '@/components/icons/MagnifyingGlassIcon';
import { NotePencilIcon } from '@/components/icons/NotePencilIcon';
import { PaperPlaneRightIcon } from '@/components/icons/PaperPlaneRightIcon';
import { PencilSimpleIcon } from '@/components/icons/PencilSimpleIcon';
import { PlaceholderIcon } from '@/components/icons/PlaceholderIcon';
import { PlusIcon } from '@/components/icons/PlusIcon';
import { PushPinIcon } from '@/components/icons/PushPinIcon';
import { ShareNetworkIcon } from '@/components/icons/ShareNetworkIcon';
import { SignOutIcon } from '@/components/icons/SignOutIcon';
import { SlidersHorizontalIcon } from '@/components/icons/SlidersHorizontalIcon';
import { SparkleIcon } from '@/components/icons/SparkleIcon';
import { SquaresFourIcon } from '@/components/icons/SquaresFourIcon';
import { StarIcon } from '@/components/icons/StarIcon';
import type { IconWeight, WeightIconProps } from '@/components/icons/SvgIcon';
import { TagIcon } from '@/components/icons/TagIcon';
import { TrashIcon } from '@/components/icons/TrashIcon';
import { UserIcon } from '@/components/icons/UserIcon';
import { WarningCircleIcon } from '@/components/icons/WarningCircleIcon';
import { XCircleIcon } from '@/components/icons/XCircleIcon';
import { XIcon } from '@/components/icons/XIcon';

/** 시안 `Icon/<이름>` 세트(Phosphor) — 2026-12-07 동기화한 49세트 */
const ICONS: Record<string, ComponentType<WeightIconProps>> = {
  ArchiveIcon,
  ArrowDownIcon,
  ArrowSquareOutIcon,
  ArrowUpIcon,
  ArrowUpRightIcon,
  BellIcon,
  BookmarkSimpleIcon,
  CalendarBlankIcon,
  CameraIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ChatCircleIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  DotsThreeIcon,
  DownloadSimpleIcon,
  EyeIcon,
  EyeSlashIcon,
  FolderSimpleIcon,
  FunnelSimpleIcon,
  GearSixIcon,
  GlobeIcon,
  HeartIcon,
  HouseIcon,
  ImageIcon,
  InfoIcon,
  LinkSimpleIcon,
  ListIcon,
  MagnifyingGlassIcon,
  NotePencilIcon,
  PaperPlaneRightIcon,
  PencilSimpleIcon,
  PlusIcon,
  PushPinIcon,
  ShareNetworkIcon,
  SignOutIcon,
  SlidersHorizontalIcon,
  SparkleIcon,
  SquaresFourIcon,
  StarIcon,
  TagIcon,
  TrashIcon,
  UserIcon,
  WarningCircleIcon,
  XCircleIcon,
  XIcon,
};

const WEIGHTS: IconWeight[] = ['regular', 'fill', 'bold'];

/** 아이콘마다 Weight 셋 — 글자색으로 칠해서 감싼 요소의 `text-*` 를 따른다 */
function IconGallery() {
  return (
    <ul className="grid grid-cols-2 gap-16 md:grid-cols-4">
      <li className="flex flex-col items-center gap-8">
        <PlaceholderIcon className="size-dimension-24 text-gray-900" />
        <span className="typo-caption-1-regular text-gray-500">
          PlaceholderIcon
        </span>
      </li>
      {Object.entries(ICONS).map(([name, Icon]) => (
        <li key={name} className="flex flex-col items-center gap-8">
          <span className="flex gap-8">
            {WEIGHTS.map((weight) => (
              <Icon
                key={weight}
                weight={weight}
                className="size-dimension-24 text-gray-900"
              />
            ))}
          </span>
          <span className="typo-caption-1-regular text-gray-500">{name}</span>
        </li>
      ))}
    </ul>
  );
}

const meta = {
  title: '컴포넌트/Icon',
  component: IconGallery,
} satisfies Meta<typeof IconGallery>;

export default meta;

/** 왼쪽부터 Weight Regular · Fill · Bold */
export const All: StoryObj<typeof meta> = {};

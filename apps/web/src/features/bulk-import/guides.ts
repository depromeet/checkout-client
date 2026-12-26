// 내보내기 가이드의 내용 — 문구 · 그림 · 버튼은 시안 `카카오톡_기종별가이드`(4917:14983) · `크롬 / 네이버 웨일 / 노션`(5356:6170) 그대로다.
import type { StaticImageData } from 'next/image';

import android1 from '@/assets/bulk-import/android-guide1.svg';
import android2 from '@/assets/bulk-import/android-guide2.svg';
import android3 from '@/assets/bulk-import/android-guide3.svg';
import chrome1 from '@/assets/bulk-import/chrome-guide1.svg';
import chrome2 from '@/assets/bulk-import/chrome-guide2.svg';
import chrome3 from '@/assets/bulk-import/chrome-guide3.svg';
import ios1 from '@/assets/bulk-import/ios-guide1.svg';
import ios2 from '@/assets/bulk-import/ios-guide2.svg';
import ios3 from '@/assets/bulk-import/ios-guide3.svg';
import ios4 from '@/assets/bulk-import/ios-guide4.svg';
import mac1 from '@/assets/bulk-import/mac-guide1.svg';
import mac2 from '@/assets/bulk-import/mac-guide2.svg';
import mac3 from '@/assets/bulk-import/mac-guide3.svg';
import notion1 from '@/assets/bulk-import/notion-guide1.svg';
import notion2 from '@/assets/bulk-import/notion-guide2.svg';
import notion3 from '@/assets/bulk-import/notion-guide3.svg';
import whale1 from '@/assets/bulk-import/whale-guide1.svg';
import whale2 from '@/assets/bulk-import/whale-guide2.svg';
import whale3 from '@/assets/bulk-import/whale-guide3.svg';
import windows1 from '@/assets/bulk-import/window-guide1.svg';
import windows2 from '@/assets/bulk-import/window-guide2.svg';

export interface GuideStep {
  title: string;
  /** 두 줄 — 줄바꿈도 시안 그대로 */
  description: string;
  image: StaticImageData;
}

/** 아래 버튼이 하는 일 — `nextThenUpload` 는 마지막 단계 전까지 [다음] */
export type GuideAction = 'openKakaoTalk' | 'upload' | 'nextThenUpload';

export interface Guide {
  steps: readonly GuideStep[];
  action: GuideAction;
}

export type KakaoTalkGuideDevice = 'android' | 'ios' | 'mac' | 'windows';

export type BookmarkGuideBrowser = 'chrome' | 'whale';

const OPEN_CHAT_SETTINGS = {
  title: '대화방 설정 열기',
  description:
    '내보낼 카카오톡 대화방에서 오른쪽 위 ☰ 메뉴를\n누르고, 톱니바퀴 아이콘(설정)을 눌러주세요.',
};

export const KAKAO_TALK_GUIDES: Record<KakaoTalkGuideDevice, Guide> = {
  android: {
    action: 'openKakaoTalk',
    steps: [
      { ...OPEN_CHAT_SETTINGS, image: android1 },
      {
        title: '텍스트 메시지만 저장하기',
        description:
          '설정 › 대화 내용 내보내기에서\n‘텍스트 메시지만 저장’을 선택해주세요.',
        image: android2,
      },
      {
        title: 'Checkout으로 공유하기',
        description: '공유 화면이 열리면\n앱 목록에서 Checkout을 선택해주세요.',
        image: android3,
      },
    ],
  },
  ios: {
    action: 'openKakaoTalk',
    steps: [
      { ...OPEN_CHAT_SETTINGS, image: ios1 },
      {
        title: '대화 내용 내보내기',
        description:
          '설정 › 대화 내용 내보내기에서\n‘모든 메시지 도큐먼트로 저장하기’를 선택해주세요.',
        image: ios2,
      },
      {
        title: '파일 앱에서 ZIP 파일 찾기',
        description:
          '파일 앱 › 나의 iPhone › 카카오톡 폴더에서\n방금 저장한 ZIP 파일을 찾아주세요.',
        image: ios3,
      },
      {
        title: 'Checkout으로 공유하기',
        description:
          'ZIP 파일을 길게 눌러 ‘공유’를 누르고,\n공유 목록에서 Checkout을 선택해주세요.',
        image: ios4,
      },
    ],
  },
  mac: {
    action: 'upload',
    steps: [
      {
        title: '채팅방 설정 열기',
        description:
          '대화방 오른쪽 위 ☰ 메뉴를 누르고,\n‘채팅방 설정’을 선택해주세요.',
        image: mac1,
      },
      {
        title: '텍스트 파일로 저장하기',
        description:
          '대화 내용 관리 탭에서\n‘텍스트 파일로 저장’을 눌러주세요.',
        image: mac2,
      },
      {
        title: '저장 위치 선택하기',
        description:
          '저장할 위치를 확인하고 ‘저장’을 눌러주세요.\n저장한 파일을 Checkout에 올리면 돼요.',
        image: mac3,
      },
    ],
  },
  windows: {
    action: 'upload',
    steps: [
      {
        title: '대화 내보내기 선택하기',
        description:
          '대화방 오른쪽 위 ☰ 메뉴에서\n‘대화 내용 › 대화 내보내기’를 선택해주세요.',
        image: windows1,
      },
      {
        title: '텍스트 파일로 저장하기',
        description:
          '저장 위치를 확인하고 ‘저장’을 눌러주세요.\n저장한 파일을 Checkout에 올리면 돼요.',
        image: windows2,
      },
    ],
  },
};

const UPLOAD_HTML = {
  title: 'Checkout에 파일 올리기',
  description: '저장한 HTML 파일을\nCheckout에 올려주세요.',
};

export const BOOKMARK_GUIDES: Record<BookmarkGuideBrowser, Guide> = {
  chrome: {
    action: 'nextThenUpload',
    steps: [
      {
        title: '북마크 관리자 열기',
        description:
          '오른쪽 위 점 세 개 메뉴에서\n‘북마크 및 목록 › 북마크 관리자’를 눌러주세요.',
        image: chrome1,
      },
      {
        title: '북마크 내보내기',
        description:
          '북마크 관리자 오른쪽 위 점 세 개 메뉴에서\n‘북마크 내보내기’를 눌러 저장해주세요.',
        image: chrome2,
      },
      { ...UPLOAD_HTML, image: chrome3 },
    ],
  },
  whale: {
    action: 'nextThenUpload',
    steps: [
      {
        title: '북마크 관리자 열기',
        description:
          '오른쪽 위 ⋯ 메뉴에서\n‘북마크 › 북마크 관리자’를 눌러주세요.',
        image: whale1,
      },
      {
        title: '북마크 내보내기',
        description:
          '북마크 관리자에서 ‘북마크 내보내기’를\n눌러 저장해주세요.',
        image: whale2,
      },
      { ...UPLOAD_HTML, image: whale3 },
    ],
  },
};

export const NOTION_GUIDE: Guide = {
  action: 'nextThenUpload',
  steps: [
    {
      title: '내보내기 열기',
      description:
        '페이지 오른쪽 위 ··· 메뉴에서\n‘더보기 › 내보내기’를 눌러주세요.',
      image: notion1,
    },
    {
      title: 'Markdown & CSV로 내보내기',
      description:
        '형식을 ‘Markdown & CSV’로 바꿔주세요.\n하위 페이지도 필요하면 토글을 켜주세요.',
      image: notion2,
    },
    {
      title: 'Checkout에 파일 올리기',
      description: '저장한 ZIP 파일을\nCheckout에 올려주세요.',
      image: notion3,
    },
  ],
};

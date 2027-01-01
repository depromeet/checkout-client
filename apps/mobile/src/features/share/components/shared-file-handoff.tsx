import { useEffect } from 'react';

import { openHostApp } from '@/features/share/share-host';
import { SHARE_ROUTES } from '@/lib/share-routes';
import { keepSharedFile } from '@/lib/shared-file';

interface SharedFileHandoffProps {
  /** 공유받은 파일의 주소 */
  uri: string;
}

/**
 * 파일을 공유받으면 담기 시트 대신 앱을 열어 링크 찾기로 보낸다(PRD IMPORT-08) — 그리는 것은 없다.
 * 파일을 두지 못해도 앱은 연다. 웹이 읽을 파일이 없는 것을 알고 안내한다.
 */
export function SharedFileHandoff({ uri }: SharedFileHandoffProps) {
  // 공유 시트가 뜨자마자 한 번 하는 일이라 누를 것이 없다
  useEffect(() => {
    void keepSharedFile(uri)
      .catch(() => console.warn('공유받은 파일을 두지 못했습니다'))
      .then(() => openHostApp(SHARE_ROUTES.sharedFile));
  }, [uri]);

  return null;
}

import { Platform } from 'react-native';

import { Directory, File, Paths } from 'expo-file-system';
// 구간을 네이티브에서 바로 base64 로 읽는 것은 아직 이쪽에만 있다 — 새 API 로 읽어 자바스크립트로 바꾸면 1MB 에 0.2초가 걸린다(결정 기록 0038)
import { readAsStringAsync } from 'expo-file-system/legacy';

import { APP_GROUP } from '@/lib/app-variant';

// 공유받은 카카오톡 대화 파일 — 공유 시트가 두고, 앱 셸이 웹의 부탁을 받아 읽고 지운다(결정 기록 0038).
// 한 번에 하나만 둔다. 대화와 상대방 이름이 들었으니 파일 이름 · 내용 · 오류(경로가 들어 있다)를 로그에 남기지 않는다.

/** iOS 는 expo-share-extension 의 Swift 가 이 이름으로 정해 둔 폴더다 — 바꾸지 않는다 */
const DIRECTORY_NAME = 'sharedData';

/** 안드로이드에서 복사해 둘 이름 — 원래 이름에는 대화방 이름이 들 수 있어 쓰지 않는다 */
const FILE_NAME = 'shared-file';

/** 공유 시트와 앱이 같이 보는 폴더. App Group 저장소를 열 수 없으면(서명에 App Group 이 빠진 빌드) null */
function findDirectory(): Directory | null {
  const parent =
    Platform.OS === 'ios'
      ? Paths.appleSharedContainers[APP_GROUP]
      : Paths.cache;
  return parent === undefined ? null : new Directory(parent, DIRECTORY_NAME);
}

function findFile(): File | null {
  const directory = findDirectory();
  if (directory === null || !directory.exists) return null;
  return directory.list().find((entry) => entry instanceof File) ?? null;
}

/**
 * 공유 시트가 받은 파일을 앱이 읽을 수 있는 곳에 둔다. 앞서 받은 파일은 지운다.
 * iOS 는 시트가 뜨기 전에 Swift 가 이미 옮겨 두어 할 일이 없다. 안드로이드는 시트가 닫히면 주소를 읽을 권한이 사라져 복사한다.
 */
export async function keepSharedFile(uri: string): Promise<void> {
  if (Platform.OS === 'ios') return;
  deleteSharedFile();
  const directory = findDirectory();
  if (directory === null) return;
  directory.create({ intermediates: true, idempotent: true });
  await new File(uri).copy(new File(directory, FILE_NAME));
}

/** 공유받은 파일의 한 구간(base64)과 전체 크기. 파일이 없거나 읽지 못하면 null — 웹이 "파일을 읽지 못했어요"로 알린다 */
export async function readSharedFilePart(
  offset: number,
  length: number,
): Promise<{ fileSize: number; data: string } | null> {
  try {
    const file = findFile();
    if (file === null) return null;
    const data = await readAsStringAsync(file.uri, {
      encoding: 'base64',
      position: offset,
      length,
    });
    return { fileSize: file.size, data };
  } catch {
    return null;
  }
}

/** 공유받은 파일을 지운다 — 다 썼거나, 쓰다 말고 남았을 때 */
export function deleteSharedFile(): void {
  try {
    const directory = findDirectory();
    if (directory !== null && directory.exists) directory.delete();
  } catch {
    console.warn('공유받은 파일을 지우지 못했습니다');
  }
}

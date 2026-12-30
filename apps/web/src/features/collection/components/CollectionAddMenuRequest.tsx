'use client';

/**
 * 다른 화면에서 컬렉션으로 옮기며 담기 메뉴를 펼쳐 달라는 요청 — 챗봇 [정보 담기]가 남기고 컬렉션의 `CollectionAddMenu` 가 읽는다(PRD CHAT-05, #457).
 * 화면이 바뀌어도 남도록 루트 레이아웃이 화면을 감싸 둔다.
 * 주소에 싣지 않는다 — 메뉴를 닫은 뒤 새로고침 · 뒤로 가기를 하면 다시 열리고, 앱에서 이미 지나온 컬렉션으로 돌아갈 때(`useAppTabNavigation`)는 실을 수 없다.
 */
import { createContext, type ReactNode, use, useState } from 'react';

interface AddMenuRequest {
  /** 아직 닫지 않은 요청이 있는지 */
  isRequested: boolean;
  request: () => void;
  /** 메뉴를 닫거나 메뉴에서 다음으로 넘어갔다 — 컬렉션에 다시 와도 열리지 않게 지운다 */
  clear: () => void;
}

const AddMenuRequestContext = createContext<AddMenuRequest | null>(null);

/** `CollectionAddMenuRequest` 밖에서 부르면 요청을 전할 곳이 없어 던진다 */
export function useCollectionAddMenuRequest() {
  const request = use(AddMenuRequestContext);
  if (request === null)
    throw new Error(
      'useCollectionAddMenuRequest 는 CollectionAddMenuRequest 안에서만 쓴다',
    );
  return request;
}

interface CollectionAddMenuRequestProps {
  /** 요청하는 화면과 메뉴가 있는 화면 */
  children: ReactNode;
}

export function CollectionAddMenuRequest({
  children,
}: CollectionAddMenuRequestProps) {
  const [isRequested, setIsRequested] = useState(false);

  return (
    <AddMenuRequestContext
      value={{
        isRequested,
        request: () => setIsRequested(true),
        clear: () => setIsRequested(false),
      }}
    >
      {children}
    </AddMenuRequestContext>
  );
}

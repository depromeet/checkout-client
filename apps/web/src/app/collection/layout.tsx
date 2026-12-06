// 탭 화면 본문 — 하단 탭(루트 레이아웃)을 맨 아래로 밀도록 남은 높이를 채운다
export default function CollectionLayout({
  children,
}: LayoutProps<'/collection'>) {
  return <main className="flex flex-1 flex-col">{children}</main>;
}

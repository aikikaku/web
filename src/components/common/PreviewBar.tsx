/** microCMS の画面プレビューで下書きを開いているときだけ、ページの上に出す帯 */
export default function PreviewBar({ path }: { path: string }) {
  return (
    <div className="bg-dark-green text-white">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 tablet:px-10 py-2 font-gothic font-medium text-[0.875rem] leading-[1.6]">
        <p>下書きのプレビューです（公開前の内容を表示しています）</p>
        {/* Link だと先読みでプレビューが終わってしまうので、ふつうのリンクにする */}
        <a href={`/api/preview/exit?path=${encodeURIComponent(path)}`} className="underline underline-offset-4">
          プレビューを終える
        </a>
      </div>
    </div>
  );
}

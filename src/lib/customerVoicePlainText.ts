/**
 * お客様の声の HTML を、カードや抜粋用のプレーンテキストにする。
 * タグを除いたあと、microCMS のリッチテキストが付けるよくある HTML エンティティを戻す。
 * `&amp;` は最後に戻す（先に戻すと `&amp;quot;` が `"` まで二重に戻ってしまう）
 */
export function customerVoicePlainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

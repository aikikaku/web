/**
 * microCMS のコンテンツ ID に使われる文字（英数字・ハイフン・アンダースコア）だけか。
 * ID は SDK が URL のパスにそのまま足すため、URL やフォームから来た値は必ずここを通す
 * （「/」「?」「..」を含む値で、ほかの API・ほかの問い合わせ条件を読ませないため）
 */
export function isContentId(id: unknown): id is string {
  return typeof id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(id);
}

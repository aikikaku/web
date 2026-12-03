/**
 * 目次の index 番目の項目（id="toc-{index}" の要素）へスクロールする。
 *
 * 飛んだ先は、画面上部に固定しているヘッダーのすぐ下に出す。ヘッダーの高さは rem で決まり
 * （PC 6.125rem / SP 3.8rem）、PC では画面幅に合わせて 1440px の 98px から 1920px の 131px まで拡大する。
 * そのため、引く量も rem で渡す（px で引いていた時は、1440px より広い画面で見出しがヘッダーの下に隠れた。高野さんのコメント）
 */
export function scrollToToc(index: number, offsetRem: number): void {
  const el = document.getElementById(`toc-${index}`);
  if (!el) return;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offsetRem * rem, behavior: 'smooth' });
}

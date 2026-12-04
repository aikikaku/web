/**
 * 目次の index 番目の項目（id="toc-{index}" の要素）へスクロールする。
 *
 * 飛んだ先は、画面上部に固定しているヘッダーのすぐ下に出す。ヘッダーの高さは文字と同じ単位で決まり
 * （PC 6.125rem / SP 4.5rem）、993〜1439px では画面幅に合わせて縮み、1440px 以上では 98px のまま変わらない
 * （globals.css「画面幅と寸法」）。そのため、引く量も rem で渡してルートの文字サイズで px に換算する
 */
export function scrollToToc(index: number, offsetRem: number): void {
  const el = document.getElementById(`toc-${index}`);
  if (!el) return;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offsetRem * rem, behavior: 'smooth' });
}

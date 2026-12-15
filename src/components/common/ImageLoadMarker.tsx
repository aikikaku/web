'use client';

import { useEffect } from 'react';

/**
 * 読み込みが終わった（または失敗した）写真の img に data-loaded を付ける。
 * 写真の枠のスケルトン（globals.css の .img-skeleton）は、中の写真に data-loaded が付くまで明滅する。
 * CMS の本文（dangerouslySetInnerHTML）の img にも効かせるため、部品ごとの onLoad ではなく main 全体を見る。
 */
export default function ImageLoadMarker() {
  useEffect(() => {
    const watched = new WeakSet<HTMLImageElement>();
    const mark = (img: HTMLImageElement) => img.setAttribute('data-loaded', '');
    const watch = (img: HTMLImageElement) => {
      if (watched.has(img)) return;
      watched.add(img);
      if (img.complete) {
        mark(img);
        return;
      }
      img.addEventListener('load', () => mark(img), { once: true });
      img.addEventListener('error', () => mark(img), { once: true });
    };
    const scan = () => document.querySelectorAll<HTMLImageElement>('main img:not([data-loaded])').forEach(watch);

    scan();
    // ページ移動・ページ送り・遅れて出る部品で増えた写真も拾う
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);

  return null;
}

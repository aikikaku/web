'use client';

import { useEffect } from 'react';

/**
 * 読み込みが終わった（または失敗した）写真の img に data-loaded を付ける。
 * 写真の枠のスケルトン（globals.css の .img-skeleton）は、中の写真に data-loaded が付くまで明滅する。
 * CMS の本文（dangerouslySetInnerHTML）の img にも効かせるため、部品ごとの onLoad ではなく main 全体を見る。
 *
 * 本文の写真は、縮めた画像（microCMS の画像 API）で読み込み、元の画像を data-raw-src に持っている（richTextHtml.ts）。
 * 画像 API が失敗したとき（一部の PNG は 422 を返す）は、元の画像に切り替えて読み込み直す（CmsImage と同じ救済）。
 */
export default function ImageLoadMarker() {
  useEffect(() => {
    const watched = new WeakSet<HTMLImageElement>();
    const mark = (img: HTMLImageElement) => img.setAttribute('data-loaded', '');
    /** 元の画像に切り替える。切り替えたら true */
    const switchToRaw = (img: HTMLImageElement) => {
      const raw = img.getAttribute('data-raw-src');
      if (!raw) return false;
      img.removeAttribute('data-raw-src');
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');
      img.src = raw;
      return true;
    };
    const watch = (img: HTMLImageElement) => {
      if (watched.has(img)) return;
      watched.add(img);
      // 読み込みに失敗済み（complete で幅 0）なら、元の画像に切り替えて待つ
      if (img.complete && !(img.naturalWidth === 0 && switchToRaw(img))) {
        mark(img);
        return;
      }
      img.addEventListener('load', () => mark(img), { once: true });
      const onError = () => {
        if (switchToRaw(img)) return;
        img.removeEventListener('error', onError);
        mark(img);
      };
      img.addEventListener('error', onError);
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

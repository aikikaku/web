'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

declare global {
  interface Window {
    FONTPLUS?: {
      reload?: (init?: boolean) => void;
    };
  }
}

/** FONTPLUS が未読み込み・失敗しても画面を壊さない */
function reloadFontplusSubset() {
  try {
    window.FONTPLUS?.reload?.(false);
  } catch {
    // スクリプト未読み込みや例外時は、フォールバックの Shippori Mincho のまま表示する
  }
}

/**
 * App Router のクライアント遷移後に、FONTPLUS のサブセットを新しい文字へ当て直す。
 * ダイナミックサブセット方式のため、遷移後や遅れて出る見出しには reload(false) が必要。
 */
export default function FontplusReloader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;

  useEffect(() => {
    let cancelled = false;
    let retryTimer = 0;
    let delayedTimer = 0;
    let attempts = 0;

    const tryReload = () => {
      if (cancelled) return;
      if (typeof window.FONTPLUS?.reload === 'function') {
        reloadFontplusSubset();
        // ストリーミングや遷移直後に差し込まれる文字を拾う
        delayedTimer = window.setTimeout(() => {
          if (!cancelled) reloadFontplusSubset();
        }, 300);
        return;
      }
      attempts += 1;
      if (attempts < 25) {
        retryTimer = window.setTimeout(tryReload, 120);
      }
    };

    const raf = window.requestAnimationFrame(tryReload);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      window.clearTimeout(retryTimer);
      window.clearTimeout(delayedTimer);
    };
  }, [routeKey]);

  return null;
}

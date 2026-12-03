'use client';

import { useEffect, useRef, useState } from 'react';
import { OFFICE_EMBED_SRC, mountOfficeMap } from '@/lib/officeMap';

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const TITLE = 'アイ企画の所在地（Google マップ）';

/**
 * 会社概要の事務所の地図。
 * - API キー（NEXT_PUBLIC_GOOGLE_MAPS_API_KEY）がある時: デザインの色の地図（Figma 4470:14228。lib/officeMap.ts）
 * - キーが無い時・地図を読み込めない時・キーが使えない時: 今までの Google マップの埋め込み（iframe。キー不要）
 * 枠の大きさ・角丸・線は className で受け取る（どちらの地図でも同じ枠）
 */
export default function OfficeMap({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = ref.current;
    const apiKey = API_KEY;
    if (!apiKey || !element) return;
    let cancelled = false;
    const fallback = () => {
      if (!cancelled) setFailed(true);
    };
    // キーが無効・このサイトが許可されていない時は Google がこの関数を呼ぶ。埋め込みの地図に切り替える
    window.gm_authFailure = fallback;
    // ページの下のほうにあるので、近づいてから読み込む（地図まで見ない人には読み込ませない）
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        mountOfficeMap(element, apiKey).catch(fallback);
      },
      { rootMargin: '400px' },
    );
    observer.observe(element);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  if (!API_KEY || failed) {
    return <iframe src={OFFICE_EMBED_SRC} title={TITLE} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen className={className} />;
  }
  return <div ref={ref} role="region" aria-label={TITLE} className={className} />;
}

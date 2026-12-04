'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import SliderDots from '@/components/ui/content/SliderDots';

const slides = [
  // 1枚目は Figma 4470:14736 の切り出し (hero-1.jpg を w191.51%/left-45.76%/top4.24% で拡大・下揃え)
  // を書き出した SP 専用画像 (374×354 @2x)
  '/images/home/hero-1-sp.jpg',
  // 2・3枚目は Figma に SP の指定が無いため、PC ヒーローの各セットの大枠と同じ写真（heroSets.ts）
  '/images/home/hero/set2-main.jpg',
  '/images/home/hero/set3-main.jpg',
];

const DISPLAY_MS = 4500; // 各画像の表示時間
const FADE_MS = 1000; // クロスフェード時間

// 指で横に動かした時、これより大きければスライドを切り替える
const SWIPE_MIN_PX = 40;

/**
 * SP ヒーロースライドショー (デザインレビュー VEz1nsZDWbIP)。
 * - 画像切り替えはスライドではなくクロスフェード（ふわっと）。
 * - 自動再生。指で左右にスワイプするか、下のドットを押しても切り替わる（デザインレビュー mFdVGTSaj7dE「切り替わらない」）。
 *   手で切り替えた後は、その写真を DISPLAY_MS 見せてから自動再生を続ける。
 * - 停止ボタンは置かない（1 周が短いため。デザインレビュー mFdVGTSaj7dE）。
 * - prefers-reduced-motion 時は自動再生せず、フェードも無効（即時切替）。スワイプとドットでは切り替えられる。
 */
export default function HeroSlideshowSP() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [reduced, setReduced] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setReduced(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  }, []);

  // 写真が替わるたびに数え直す（手で切り替えた直後に、すぐ次へ進まないように）
  useEffect(() => {
    if (reduced) return;
    const timer = setTimeout(() => setActiveIndex((i) => (i + 1) % slides.length), DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [activeIndex, reduced]);

  const goTo = (index: number) => setActiveIndex((index + slides.length) % slides.length);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    // 縦のスクロールは切り替えにしない
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy)) return;
    goTo(activeIndex + (dx < 0 ? 1 : -1));
  };

  return (
    // 画像→ドットの間隔は 32px (Figma 4470:14732: component→Navigation-Slideshow gap-32)
    <div className="flex flex-col gap-8 tablet:hidden">
      <div className="relative h-[22.125rem] tablet:h-[32rem]" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {/* 画像は右へ 16px はみ出す rounded-l-3xl コンテナ内でクロスフェード */}
        <div className="relative h-full w-full -mr-4 tablet:mr-0 rounded-l-3xl tablet:rounded-3xl overflow-hidden">
          {slides.map((src, i) => (
            <div
              key={src}
              className="absolute inset-0 transition-opacity ease-in-out"
              style={{
                opacity: i === activeIndex ? 1 : 0,
                transitionDuration: reduced ? '0ms' : `${FADE_MS}ms`,
              }}
              aria-hidden={i === activeIndex ? undefined : true}
            >
              {/* 表示中の写真はゆっくり引いていく（Ken Burns）。表示のたびに最初から */}
              <div className={`absolute inset-0 ${i === activeIndex && !reduced ? 'ken-burns' : ''}`}>
                <Image
                  src={src}
                  alt={`三島の風景 ${i + 1}`}
                  fill
                  className="object-cover"
                  // 2・3 枚目も最初から読み込む（遅延読み込みだと、切り替わった時にまだ届いておらず空の枠が出ることがある）
                  priority={i === 0}
                  loading={i === 0 ? undefined : 'eager'}
                  sizes="100vw"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* dots */}
      <div className="flex items-center justify-center">
        <SliderDots
          count={slides.length}
          activeIndex={activeIndex}
          onDotClick={goTo}
          size="sm"
        />
      </div>
    </div>
  );
}

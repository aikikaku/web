'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import SliderDots from '@/components/ui/content/SliderDots';
import { imageSizes } from '@/lib/breakpoints';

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

type Slide = { activeIndex: number; prevIndex: number | null };
/** index 番目（範囲外は先頭・末尾へ回す）を表示中にし、今の写真を「直前」として残す */
function show(s: Slide, index: number): Slide {
  const next = (index + slides.length) % slides.length;
  return next === s.activeIndex ? s : { activeIndex: next, prevIndex: s.activeIndex };
}

/**
 * SP ヒーロースライドショー (デザインレビュー VEz1nsZDWbIP)。
 * - 画像切り替えはスライドではなくクロスフェード（ふわっと）。
 * - 自動再生。指で左右にスワイプするか、下のドットを押しても切り替わる（デザインレビュー mFdVGTSaj7dE「切り替わらない」）。
 *   手で切り替えた後は、その写真を DISPLAY_MS 見せてから自動再生を続ける。
 * - 停止ボタンは置かない（1 周が短いため。デザインレビュー mFdVGTSaj7dE）。
 * - prefers-reduced-motion 時は自動再生せず、フェードも無効（即時切替）。スワイプとドットでは切り替えられる。
 */
export default function HeroSlideshowSP() {
  // 表示中の写真と、その直前に表示していた写真（フェードで消えていく間も拡大の動きを続けるために持つ）
  const [{ activeIndex, prevIndex }, setSlide] = useState<Slide>({ activeIndex: 0, prevIndex: null });
  const [reduced, setReduced] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setReduced(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  }, []);

  // 写真が替わるたびに数え直す（手で切り替えた直後に、すぐ次へ進まないように）
  useEffect(() => {
    if (reduced) return;
    const timer = setTimeout(() => setSlide((s) => show(s, s.activeIndex + 1)), DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [activeIndex, reduced]);

  const goTo = (index: number) => setSlide((s) => show(s, index));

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
    // 横長の画面では見出しの右に置く。幅は写真の枠に合わせ（ドットを写真の真ん中に置くため）、収まらなければ縮む
    <div className="flex flex-col gap-8 tablet:hidden sp-landscape:gap-4 sp-landscape:ml-auto sp-landscape:min-w-0">
      {/* touch-pan-y: 縦のスクロールはブラウザに任せ、横の動き（スワイプ）はここで受ける。
          枠の高さは globals.css の hero-sp-frame（幅の広い画面・横長の画面で、写真が帯に切り抜かれないようにする） */}
      <div className="hero-sp-frame relative touch-pan-y" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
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
              {/* 表示中の写真はゆっくり引いていく（Ken Burns）。表示のたびに最初から。
                  消えていく写真にも付けたままにする（切り替えの瞬間に外すと、拡大率が 1.06 → 1 に一瞬で戻り、写真が縮んで見える。PC の HeroSets と同じ扱い） */}
              <div className={`absolute inset-0 ${(i === activeIndex || i === prevIndex) && !reduced ? 'ken-burns' : ''}`}>
                <Image
                  src={src}
                  alt={`三島の風景 ${i + 1}`}
                  fill
                  className="object-cover"
                  // 2・3 枚目も最初から読み込む（遅延読み込みだと、切り替わった時にまだ届いておらず空の枠が出ることがある）
                  priority={i === 0}
                  loading={i === 0 ? undefined : 'eager'}
                  // PC（993px 以上と、折りたたみを開いた画面などの横長の画面）ではこの部品は表示しない。最小の画像だけを取らせ、画面幅いっぱいの写真を 3 枚読み込ませない
                  sizes={imageSizes({ pc: '1px', sp: '100vw' })}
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

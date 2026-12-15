'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { imageSizes, SP_MEDIA } from '@/lib/breakpoints';

/**
 * Figma 4211:11595 / 4211:11618 「card-story」レイアウト。
 *
 * SP では、メイン写真 (358×268) の下に小さい縦長写真 2 枚 (119×159) が
 * 重なるように配置される。デザイナーの仕様で、SP の場合はスクロール時に
 * 小さい写真がメイン写真の上に少しずつせり上がるパララックスを期待されている。
 *
 * PC では、左 280×368 + 中央 704×469 + 右 280×374 の 3 枚レイアウト。
 *
 * Figma Handoff 20260724 (/message SP 4470:15738・/staff-interview SP 4470:15762) では SP の写真の
 * 切り出しが PC と異なるため、sp* で SP 専用画像を渡せる (省略時は PC と同じ画像)。SP 小写真は角丸 12。
 */
export default function HeroCardStory({
  mainImage,
  leftImage,
  rightImage,
  spMainImage,
  spLeftImage,
  spRightImage,
  mainAlt = '',
  priority = false,
}: {
  mainImage: string;
  leftImage: string;
  rightImage: string;
  /** SP 用メイン写真 (358×268)。省略時は mainImage */
  spMainImage?: string;
  /** SP 用左下写真 (119×159)。省略時は leftImage */
  spLeftImage?: string;
  /** SP 用右下写真 (119×159)。省略時は rightImage */
  spRightImage?: string;
  mainAlt?: string;
  priority?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const left = leftRef.current;
    const right = rightRef.current;
    if (!container || !left || !right) return;

    const mql = window.matchMedia(SP_MEDIA);
    let raf = 0;
    let baseScrollY: number | null = null;

    const update = () => {
      raf = 0;
      if (!mql.matches) {
        // PC ではパララックスを掛けない (Figma の位置に固定)
        left.style.transform = '';
        right.style.transform = '';
        return;
      }
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 1;

      // 基準スクロール位置 = container が viewport 下端から半分入る瞬間。
      // それより上に来たら (= 既に画面下半分に入っている) パララックス開始。
      // それまでは offset = 0 で Figma 通りの位置に固定。
      const containerCenter = rect.top + rect.height / 2;
      if (containerCenter >= vh) {
        // container 中心がまだ viewport 下端より下 → まだスクロールが届いていない
        left.style.transform = 'translateY(0px)';
        right.style.transform = 'translateY(0px)';
        baseScrollY = null;
        return;
      }
      if (baseScrollY === null) {
        baseScrollY = window.scrollY;
      }
      // baseScrollY を超えてスクロールした分だけ上方向にスライド (cap -80px)
      const delta = Math.max(0, window.scrollY - baseScrollY);
      const offset = -Math.min(delta * 0.3, 80);
      left.style.transform = `translateY(${offset}px)`;
      right.style.transform = `translateY(${offset * 1.3}px)`;
    };

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={containerRef}>
      {/* SP: card-story (358 wide × 507 tall, 3 photos with overlap) */}
      <div className="tablet:hidden relative w-full max-w-[22.375rem] mx-auto h-[31.6875rem]">
        {/* メイン写真 (top, 358×268) */}
        <div className="hero-card-in absolute left-0 top-0 w-full aspect-[358/268] rounded-2xl overflow-hidden">
          <Image
            src={spMainImage ?? mainImage}
            alt={mainAlt}
            fill
            className="object-cover"
            priority={priority}
            sizes={imageSizes({ pc: '0px', sp: '100vw' })}
          />
        </div>
        {/* 左下の縦長写真 (32, 300, 119×159)。パララックス付きのため登場は opacity のみ */}
        <div
          ref={leftRef}
          className="hero-card-fade absolute z-10 rounded-xl overflow-hidden will-change-transform transition-none"
          style={{ left: '32px', top: '300px', width: '119px', height: '159px', animationDelay: '0.15s' }}
        >
          <Image src={spLeftImage ?? leftImage} alt="" fill className="object-cover" sizes="119px" />
        </div>
        {/* 右下の縦長写真 (207, 348, 119×159) */}
        <div
          ref={rightRef}
          className="hero-card-fade absolute z-10 rounded-xl overflow-hidden will-change-transform transition-none"
          style={{ left: '207px', top: '348px', width: '119px', height: '159px', animationDelay: '0.3s' }}
        >
          <Image src={spRightImage ?? rightImage} alt="" fill className="object-cover" sizes="119px" />
        </div>
      </div>

      {/* PC: 3 枚レイアウト (左 280×368 / 中央 704 / 右 280×374)
          Figma 1440 フレームで left=0, center=368-1072 (= viewport center ± 352), right=1160-1440。
          viewport > 1440 でも左右の写真は viewport edge に貼り付くべきなので max-w-1440 を使わず
          viewport 直接アンカリング (left-0 / right-0) する。center は left-1/2 -translate-x-1/2。 */}
      <div className="hidden tablet:block relative w-full h-[52.375rem]">
        <div className="hero-card-in absolute left-0 top-[29.375rem] w-[17.5rem] h-[23rem] rounded-2xl overflow-hidden" style={{ animationDelay: '0.15s' }}>
          <Image
            src={leftImage}
            alt=""
            fill
            className="object-cover"
            sizes={imageSizes({ wide: '19.44vw', pc: '280px', sp: '0px' })}
          />
        </div>
        {/* 中央メインは -translate-x-1/2 で中央寄せ。登場アニメの transform と競合するため
            translate は外側ラッパー、アニメは内側に分離する。 */}
        <div className="absolute left-1/2 -translate-x-1/2 top-[16.1875rem] w-[44rem]">
          <div className="hero-card-in aspect-[704/469] rounded-2xl overflow-hidden">
            <Image
              src={mainImage}
              alt={mainAlt}
              fill
              className="object-cover"
              priority={priority}
              sizes={imageSizes({ wide: '48.89vw', pc: '704px', sp: '0px' })}
            />
          </div>
        </div>
        <div className="hero-card-in absolute right-0 top-[6rem] w-[17.5rem] h-[23.375rem] rounded-2xl overflow-hidden" style={{ animationDelay: '0.3s' }}>
          <Image
            src={rightImage}
            alt=""
            fill
            className="object-cover"
            sizes={imageSizes({ wide: '19.44vw', pc: '280px', sp: '0px' })}
          />
        </div>
      </div>
    </div>
  );
}

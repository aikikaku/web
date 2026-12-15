'use client';

import Image from 'next/image';
import { useState, useEffect, useRef, type ReactNode } from 'react';
import { MicroCMSImage } from '@/types/microcms';
import { getImageUrl } from '@/lib/microcms/image';
import CmsImage from '@/components/common/CmsImage';
import { GALLERY_MAX_IMAGES } from '@/lib/propertyDisplay';
import { imageSizes } from '@/lib/breakpoints';

interface PropertyDetailClientProps {
  allImages: MicroCMSImage[];
  title: string;
  isSold?: boolean;
  /** PC で詳細パネル（タイトル・価格 etc）と PC サムネイル列を一緒に レンダリングしたい場合に
      detailsSlot に渡す。サムネイルは右カラム下端に表示するため、`detailsSlot` 〜 PC サムネイル を
      PropertyDetailClient 内で同じ親に持たせて activeIndex をクライアント側で制御する。 */
  detailsSlot?: ReactNode;
  /** SP のラベル overlay (画像内 top) を渡す場合 */
  spLabelsSlot?: ReactNode;
}

/**
 * 物件詳細ページの hero card クライアント部分。サムネイル click ↔ メイン画像切替を一元管理する。
 * SP: image (with optional spLabelsSlot overlay) → SP サムネイル → details
 * PC: image | (details + PC サムネイル下端) を 2 カラムで配置（外側 page.tsx で flex-row 配置）
 */
export default function PropertyDetailClient({
  allImages,
  title,
  isSold = false,
  detailsSlot,
  spLabelsSlot,
}: PropertyDetailClientProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  // メイン画像（先頭）のロード完了までサムネイルはクリック不可＋ローディング表示。
  // これによりロード前クリックで切り替わらない問題を防ぐ。
  const [ready, setReady] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // onLoad はキャッシュ済み画像では発火しないことがあるため保険を用意:
  // (1) マウント時に既に complete なら即 ready、(2) 最大2sで必ず解除（スタック防止）
  useEffect(() => {
    const img = wrapRef.current?.querySelector('img');
    if (img && img.complete) {
      setReady(true);
      return;
    }
    const t = setTimeout(() => setReady(true), 2000);
    return () => clearTimeout(t);
  }, []);

  const thumbClass = (index: number) =>
    `relative overflow-hidden img-skeleton transition-opacity ${
      index === selectedIndex ? 'opacity-100' : 'opacity-[0.15] hover:opacity-50'
    } ${!ready ? 'pointer-events-none opacity-40 cursor-wait' : ''}`;

  return (
    <div className="flex flex-col tablet:flex-row tablet:gap-[3.75rem] w-full">
      {/* 画像 + (SP のみ) サムネイル */}
      <div className="w-full tablet:w-[40.375rem] tablet:shrink-0">
        {/* 読み込み中のスケルトン。写真の枠（data-motion-fade）は 1 枚目が読み込み終わるまで枠ごと透明なので、
            スケルトンは枠の外側に置く。枠の中も、選んだ写真がまだ読み込み中の時のためにスケルトンにする */}
        <div className="img-skeleton rounded-2xl tablet:rounded-3xl">
          <div ref={wrapRef} data-motion-fade className="relative aspect-[646/485] rounded-2xl tablet:rounded-3xl overflow-hidden img-skeleton">
            {/* 全画像をスタックし opacity で切り替え → クリック時に即時切替（都度ロード待ちが無い） */}
            {allImages.map((image, i) => (
              <CmsImage
                key={i}
                image={image}
                alt={i === selectedIndex ? title : ''}
                fill
                className={`object-cover transition-opacity duration-300 ease-out ${i === selectedIndex ? 'opacity-100' : 'opacity-0'}`}
                sizes={imageSizes({ wide: '44.86vw', pc: '646px', sp: '100vw' })}
                priority={i === 0}
                onLoad={i === 0 ? () => setReady(true) : undefined}
              />
            ))}
            {/* SP: 画像上端の暗グラデ（ラベル可読性のため。Figma 4470:14927 / PickupCard と同値） */}
            <div
              aria-hidden
              className="tablet:hidden absolute inset-0 z-10 pointer-events-none"
              style={{ backgroundImage: 'linear-gradient(to top, rgba(0,0,0,0) 73.635%, rgba(0,0,0,0.2) 92.755%)' }}
            />
            {/* 成約時は写真をブラックアウト (#33) */}
            {isSold && <div aria-hidden className="absolute inset-0 z-10 bg-black/55" />}
            {spLabelsSlot && (
              <div className="tablet:hidden absolute inset-x-0 top-0 z-20 p-2.5">
                {spLabelsSlot}
              </div>
            )}
          </div>
        </div>

        {/* SP サムネイル: 52px・角丸 8・上 16 / 下 24 (Figma 4470:14927 thumbs) */}
        {allImages.length > 1 && (
          <div className="flex tablet:hidden flex-wrap gap-2 pt-4 pb-6">
            {allImages.slice(0, GALLERY_MAX_IMAGES).map((image, index) => (
              <button
                key={index}
                type="button"
                disabled={!ready}
                onClick={() => setSelectedIndex(index)}
                aria-label={`画像 ${index + 1} を表示`}
                className={`${thumbClass(index)} rounded-lg w-[3.25rem] h-[3.25rem]`}
              >
                <Image
                  src={getImageUrl(image, { width: 100, height: 100, format: 'webp' })}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="52px"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 右カラム: details + (PC のみ) サムネイル */}
      {detailsSlot && (
        <div className="flex flex-col justify-between flex-1 min-w-0">
          {detailsSlot}
          {/* PC サムネイル: クライアント側で activeIndex を制御するため Client 内で render */}
          {allImages.length > 1 && (
            <div className="hidden tablet:flex gap-2 mt-6 w-full">
              {allImages.slice(0, GALLERY_MAX_IMAGES).map((image, index) => (
                <button
                  key={index}
                  type="button"
                  disabled={!ready}
                  onClick={() => setSelectedIndex(index)}
                  aria-label={`画像 ${index + 1} を表示`}
                  className={`${thumbClass(index)} rounded-xl flex-1 aspect-square min-w-0`}
                >
                  <Image
                    src={getImageUrl(image, { width: 200, height: 200, format: 'webp' })}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="100px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

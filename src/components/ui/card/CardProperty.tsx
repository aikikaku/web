import Link from 'next/link';
import { Property } from '@/types/microcms';
import CmsImage from '@/components/common/CmsImage';
import { BookIcon } from '@/components/ui/icons/icons';
import { getPropertyStatus, getPropertyCategoryLabel, formatPropertyPrice, formatConstructionDate } from '@/lib/propertyDisplay';
import { getPriceLabel, getPropertyLayoutCell } from '@/components/property/propertyCells';
import LayoutValue from '@/components/property/LayoutValue';
import { imageSizes } from '@/lib/breakpoints';

interface CardPropertyProps {
  property: Property;
}

export default function CardProperty({ property }: CardPropertyProps) {
  const { isSold, label: statusLabel } = getPropertyStatus(property);
  const categoryLabel = getPropertyCategoryLabel(property);
  const locationText = property.regions?.map((r) => r.name).join('・');
  const { amount: priceAmount, unit: priceUnit } = formatPropertyPrice(property, isSold);
  const layoutCell = getPropertyLayoutCell(property);

  return (
    // ホバーはカードを透過させず、写真を枠の中でゆっくり拡大し、ボタンをアウトライン → 塗りに変える（デザインレビュー rRXYDd1oEuUu）
    <Link href={`/properties/${property.id}`} className="block group w-full">
      {/* Tags above image — PC のみ。SP では画像内オーバーレイ */}
      <div className="hidden tablet:flex gap-3 items-center pb-3">
        <span className="tag">
          {categoryLabel}
        </span>
        {locationText && (
          <span className="font-gothic font-medium text-[1rem] leading-none text-dark-green">
            {locationText}
          </span>
        )}
      </div>

      {/* Image - SP: rounded-[1rem] aspect-[294/220] にラベル overlay
          Figma 4211:11989 準拠: sold 時は画像全体に dark-green 50% の暗転オーバーレイ */}
      <div className="relative aspect-[294/220] tablet:aspect-auto tablet:h-[18.3125rem] w-full rounded-2xl tablet:rounded-lg overflow-hidden img-skeleton">
        <CmsImage
          image={property.mainImage}
          alt={property.title}
          fill
          className="object-cover transition-transform duration-[800ms] group-hover:scale-[1.02]"
          sizes={imageSizes({ wide: '28.47vw', pc: '410px', sp: '100vw' })}
        />
        {/* Figma card-propaty-sp: 写真に Paper 40%（SP のみ） */}
        <div aria-hidden className="paper-overlay paper-overlay-sp" style={{ '--paper-opacity': 0.4 } as React.CSSProperties} />
        {isSold && (
          <div className="absolute inset-0 bg-dark-green/50 pointer-events-none" aria-hidden="true" />
        )}
        {/* SP: 画像内に上下グラデ + ラベル */}
        <div
          className="tablet:hidden absolute inset-0 pointer-events-none"
          aria-hidden="true"
          style={{ backgroundImage: 'linear-gradient(to top, rgba(0,0,0,0) 73.6%, rgba(0,0,0,0.2) 92.7%)' }}
        />
        <div className="tablet:hidden absolute inset-x-0 top-0 p-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="tag shrink-0">{categoryLabel}</span>
            {locationText && (
              <span className="font-gothic font-medium text-body-m text-cream truncate">
                {locationText}
              </span>
            )}
          </div>
          {statusLabel && (
            <span className="tag-dark shrink-0">
              {statusLabel}
            </span>
          )}
        </div>
        {/* PC: 画像右上に状態ラベル */}
        {statusLabel && (
          <span className="tag-dark hidden tablet:inline-flex absolute top-3 right-3">
            {statusLabel}
          </span>
        )}
      </div>

      {/* Details — SP: 外側 px なし / PC: 既存通り px-3 */}
      <div className="tablet:px-3">
        {/* Title — SP: px-2 py-6 / PC: py-6。文字色 SP black / PC dark-green (Figma 4470:14852 / 4470:14454) */}
        <div className="px-2 py-6 tablet:px-0">
          <h3
            className="font-mincho text-heading-18 tablet:text-heading-24 text-black tablet:text-dark-green"
            style={{ fontFeatureSettings: "'palt' 1" }}
          >
            {property.title}
          </h3>
        </div>

        {/* Price / Layout — borders are full-width on SP。右セル(間取り/広さ)が無い場合は border-r を出さず単独セルに。
            セル自体に左右余白なし・ラベルのみ pl-8 (Figma 4470:14454 / 4470:14852)。数値色 SP black / PC dark-green */}
        <div className="pb-3">
          <div className="flex border-t border-b border-dark-green/20">
            <div className={`flex-1 ${layoutCell ? 'border-r border-dark-green/20' : ''} pt-2 pb-4`}>
              <div className="pl-2">
                <span className="font-gothic font-medium text-body-s text-dark-green">
                  {getPriceLabel(property)}
                </span>
              </div>
              {/* 数値行の高さ: SP 32 (20px×1.6, Figma I4470:14852;4646:28875) / PC 38 (24px×1.6) */}
              <div className="flex items-end justify-center h-8 tablet:h-[2.375rem]">
                <span className="font-gothic font-medium text-category-2 tablet:text-category-1 text-black tablet:text-dark-green px-2">
                  {priceAmount}
                </span>
                {/* 単位の下の余白: SP 2px（デザインレビュー apTVGzSl3h7f）/ PC 4px */}
                <span className="font-gothic font-medium text-body-s text-black tablet:text-dark-green pb-0.5 tablet:pb-1 whitespace-nowrap">
                  {priceUnit}
                </span>
              </div>
            </div>
            {layoutCell && (
              <div className="flex-1 pt-2 pb-4">
                <div className="pl-2">
                  <span className="font-gothic font-medium text-body-s text-dark-green">
                    {layoutCell.label}
                  </span>
                </div>
                <div className="flex items-end justify-center">
                  <LayoutValue value={layoutCell.value} className="text-black tablet:text-dark-green" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* SP: Station/Construction（左・縦並び、各行 px-8）+ Arrow（右）。価格欄 pb-12 の直後・下 8 (Figma 4470:14852) */}
        <div className="tablet:hidden flex items-center justify-between pb-2">
          <div className="flex flex-col flex-1 min-w-0 pr-2">
            {property.nearestStation && (
              <span className="font-gothic font-medium text-body-m text-black truncate px-2">
                {property.nearestStation}
              </span>
            )}
            {property.constructionDate && (
              <span className="font-gothic font-medium text-body-m text-black truncate px-2">
                {formatConstructionDate(property.constructionDate)}
              </span>
            )}
          </div>
          {/* 矢印はカードの右端に揃える（右の余白をなくす。デザインレビュー G2ngZs3lrfew） */}
          <span className="flex items-center justify-center w-[2.75rem] h-[2.75rem] border border-dark-green rounded-full shrink-0">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </span>
        </div>

        {/* SP: ストーリーを読む — PC の第2ボタンと同じ内容をフル幅で表示（PC では非表示のため欠落していた）。
            上の要素（最寄駅など）との間隔は 24px = 上の行の pb-2 (8px) + pt-4 (16px)（デザインレビュー nH4itqGO1Ztr） */}
        {isSold && property.story && (
          <div className="tablet:hidden pt-4 pb-2">
            <span className="btn-cta btn-outline-fill w-full">
              <BookIcon />
              ストーリーを読む
            </span>
          </div>
        )}

        {/* PC: Station/Construction（dark-green, Figma 4470:14454） */}
        <div className="hidden tablet:flex items-center pb-6">
          <div className="flex flex-row items-center">
            {property.nearestStation && (
              <span className="font-gothic font-medium text-body-m text-dark-green px-2">
                {property.nearestStation}
              </span>
            )}
            {property.constructionDate && (
              <span className="font-gothic font-medium text-body-m text-dark-green px-2">
                {formatConstructionDate(property.constructionDate)}
              </span>
            )}
          </div>
        </div>

        {/* PC Buttons */}
        <div className="hidden tablet:flex items-center gap-2.5">
          <div className={`flex items-center w-full ${isSold && property.story ? 'justify-between' : 'gap-2.5'}`}>
            {/* 高さはボタン（44px 固定）に任せる。枠に rem の高さを持たせると、1440px 以上で枠だけ広がりボタンの下に余白が増える */}
            <div className={isSold && property.story ? 'w-[11.6875rem]' : 'flex-1 min-w-[11rem]'}>
              <span className="btn-cta btn-outline-fill w-full">
                物件詳細
              </span>
            </div>
            {isSold && property.story && (
              <div className="w-[11.6875rem]">
                <span className="btn-cta btn-outline-fill w-full">
                  <BookIcon />
                  ストーリーを読む
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

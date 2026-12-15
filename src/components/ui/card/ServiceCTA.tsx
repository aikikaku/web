import Image from 'next/image';
import Link from 'next/link';
import Arrow from '@/components/ui/interactive/Arrow';
import ParallaxLayer from '@/components/common/ParallaxLayer';
import { imageSizes } from '@/lib/breakpoints';

/**
 * 「不動産をお探しの方へ / お持ちの方へ」CTA セクション。
 * /, /about, /message, /staff-interview, /for-customer 等で共有。
 *
 * Figma 4211:10153 / 4211:11110 / 4211:11395 等。
 *
 * 背景は home /service と同じ空写真。Figma の
 * `background: url(...) lightgray -263.466px -6.76px / 205.327% 353.941% no-repeat`
 * を CSS background-image で完全再現する。
 */
export default function ServiceCTA({
  customerImage = '/images/about/service-customer.jpg',
  ownerImage = '/images/about/service-owner.jpg',
  parallax = false,
}: {
  customerImage?: string;
  ownerImage?: string;
  /** TOP ページのみ背景にパララックスを付与 (Figma 4211:9984) */
  parallax?: boolean;
}) {
  const spBg = (
    <div
      aria-hidden
      className="tablet:hidden absolute inset-0 bg-[#d9d9d9] pointer-events-none select-none"
      style={{
        backgroundImage: "url('/images/home/service-bg-sp.png')",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: '50% 50%',
        backgroundSize: 'cover',
      }}
    />
  );
  const pcBg = (
    <div
      aria-hidden
      className="hidden tablet:block absolute inset-0 bg-[#d9d9d9] pointer-events-none select-none"
      style={{
        backgroundImage: "url('/images/home/service-bg.png')",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: '-263.466px -6.76px',
        backgroundSize: '205.327% 353.941%',
      }}
    />
  );
  return (
    <section className="relative py-[3.75rem] tablet:py-[6rem] overflow-hidden bg-[#d9d9d9]">
      {parallax ? (
        <ParallaxLayer strength={0.08}>
          {spBg}
          {pcBg}
        </ParallaxLayer>
      ) : (
        <>
          {spBg}
          {pcBg}
        </>
      )}
      <div className="relative px-4 tablet:px-[2.8125rem] max-w-[90rem] mx-auto">
        {/* SP: 縦積みカード (Figma 4470:14755 card-sp): 角丸12、矢印 44px 円 + 24px アイコン。
            写真上のかぶせは「お探しの方」のみ rgba(0,0,0,0.4) 一様、「お持ちの方へ」はかぶせ無し */}
        <div className="flex flex-col gap-6 tablet:hidden">
          <Link
            href="/for-customer"
            className="group relative flex items-center gap-6 rounded-xl overflow-hidden px-4 pt-9 pb-10"
          >
            <div className="absolute inset-0 -z-0">
              <Image
                src={customerImage}
                alt=""
                fill
                className="object-cover"
                sizes={imageSizes({ pc: '0px', sp: '100vw' })}
              />
              <div className="absolute inset-0 bg-black/40" />
            </div>
            <div className="relative z-10 flex-1 min-w-0 flex flex-col gap-2 text-white">
              <h2 className="font-mincho text-heading-24" style={{ fontFeatureSettings: "'palt' 1" }}>
                不動産を<br />お探しの方
              </h2>
              <p className="text-body-m font-gothic font-medium">買いたい・借りたい</p>
            </div>
            <Arrow sizeClassName="w-11 h-11" className="relative z-10" />
          </Link>

          <Link
            href="/for-owner"
            className="group relative flex items-center gap-6 rounded-xl overflow-hidden px-4 pt-9 pb-10"
          >
            <div className="absolute inset-0 -z-0">
              <Image
                src={ownerImage}
                alt=""
                fill
                className="object-cover"
                sizes={imageSizes({ pc: '0px', sp: '100vw' })}
              />
            </div>
            <div className="relative z-10 flex-1 min-w-0 flex flex-col gap-2 text-white">
              <h2 className="font-mincho text-heading-24" style={{ fontFeatureSettings: "'palt' 1" }}>
                不動産を<br />お持ちの方へ
              </h2>
              <p className="text-body-m font-gothic font-medium">売りたい・貸したい</p>
            </div>
            <Arrow sizeClassName="w-11 h-11" className="relative z-10" />
          </Link>
        </div>

        {/* PC: 横並び 2 カード (cream bg + 右に画像) */}
        <div className="hidden tablet:flex flex-row items-center justify-between gap-6">
          <Link
            href="/for-customer"
            className="group bg-cream rounded-3xl p-[1.875rem] flex flex-row gap-[1.875rem] items-start w-[40.375rem] hover:shadow-lg transition-shadow overflow-hidden"
          >
            <div className="flex flex-col justify-between flex-1 min-w-0 h-[13.75rem] pt-2 px-3">
              <div className="flex flex-col gap-2">
                <h2 className="font-mincho text-heading-32 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
                  不動産を<br />お探しの方へ
                </h2>
                <p className="text-body-l font-gothic font-medium text-dark-green">買いたい・借りたい</p>
              </div>
              <Arrow />
            </div>
            <div className="w-[18.375rem] h-[13.75rem] relative rounded-xl overflow-hidden shrink-0">
              <Image
                src={customerImage}
                alt="不動産をお探しの方へ"
                fill
                className="object-cover transition-transform duration-[800ms] group-hover:scale-[1.02]"
                sizes="(min-width: 1440px) 20.42vw, 294px"
              />
            </div>
          </Link>

          <Link
            href="/for-owner"
            className="group bg-cream rounded-3xl p-[1.875rem] flex flex-row gap-[1.875rem] items-start w-[40.375rem] hover:shadow-lg transition-shadow overflow-hidden"
          >
            <div className="flex flex-col justify-between flex-1 min-w-0 h-[13.75rem] pt-2 px-3">
              <div className="flex flex-col gap-2">
                <h2 className="font-mincho text-heading-32 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
                  不動産を<br />お持ちの方へ
                </h2>
                <p className="text-body-l font-gothic font-medium text-dark-green">売りたい・貸したい</p>
              </div>
              <Arrow />
            </div>
            <div className="w-[18.375rem] h-[13.75rem] relative rounded-xl overflow-hidden shrink-0">
              <Image
                src={ownerImage}
                alt="不動産をお持ちの方へ"
                fill
                className="object-cover transition-transform duration-[800ms] group-hover:scale-[1.02]"
                sizes="(min-width: 1440px) 20.42vw, 294px"
              />
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}

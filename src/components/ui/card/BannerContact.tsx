import Link from 'next/link';
import Image from 'next/image';
import CardContact from '@/components/ui/card/CardContact';

/**
 * お問い合わせバナー（PC・SP 兼用）。Figma 4211:10744 (SP) に準拠。
 * SP: pt-[2rem] pb-[3.75rem] px-[1rem] rounded-[1rem]、テキスト + 縦積みピル ボタン2つ。
 * PC: 既存の横並びレイアウト維持。
 * ボタンはどれも問い合わせページへ（お探しの方 = 購入相談、お持ちの方 = 売却相談、その他 = 総合）。
 * /for-customer・/for-owner の問い合わせ部品と行き先をそろえる
 */
export default function BannerContact() {
  return (
    // セクション余白: Figma Handoff 4470:14484 (PC px-45 / pb-144) / 4470:14871 (SP px-16 / pb-120)
    <section className="px-4 tablet:px-[2.8125rem] pb-[7.5rem] tablet:pb-36">
      {/* SP */}
      <div className="tablet:hidden relative rounded-2xl overflow-hidden pt-8 pb-[3.75rem] px-4 min-h-[26.5625rem] flex flex-col justify-between">
        <div className="absolute inset-0">
          <Image src="/images/home/cta-banner.jpg" alt="" fill className="object-cover" />
          <div aria-hidden className="paper-overlay" />
          <div
            className="absolute inset-0"
            style={{ backgroundImage: 'linear-gradient(-46deg, rgb(var(--overlay-dark) / 0.1) 0%, rgb(var(--overlay-dark) / 0.25) 87%)' }}
          />
        </div>
        <div className="relative z-10 flex flex-col gap-2 text-white">
          <p className="font-gothic font-medium text-body-s">お問い合わせ</p>
          <p
            className="font-mincho text-heading-24"
            style={{ fontFeatureSettings: "'palt' 1" }}
          >
            不動産に関すること、<br />
            ぜひご相談ください。
          </p>
        </div>
        <div className="relative z-10 flex flex-col gap-4 items-center">
          <Link
            href="/contact?category=buy"
            className="btn-label-fix flex items-center justify-center w-full max-w-[20.375rem] h-12 rounded-full bg-cream/95 border border-cream shadow-[0_0_16px_rgba(0,0,0,0.16)] font-gothic font-medium text-[1rem] leading-none text-dark-green hover:opacity-70 transition-opacity"
          >
            不動産をお探しの方
          </Link>
          <Link
            href="/contact?category=sell"
            className="btn-label-fix flex items-center justify-center w-full max-w-[20.375rem] h-12 rounded-full bg-cream/95 border border-cream shadow-[0_0_16px_rgba(0,0,0,0.16)] font-gothic font-medium text-[1rem] leading-none text-dark-green hover:opacity-70 transition-opacity"
          >
            不動産をお持ちの方
          </Link>
          <Link
            href="/contact"
            className="btn-label-fix flex items-center justify-center w-full max-w-[20.375rem] h-12 rounded-full bg-cream/95 border border-cream shadow-[0_0_16px_rgba(0,0,0,0.16)] font-gothic font-medium text-[1rem] leading-none text-dark-green hover:opacity-70 transition-opacity"
          >
            その他のお問い合わせ
          </Link>
        </div>
      </div>

      {/* PC（既存レイアウト維持） */}
      {/* バナー内側: Figma 4470:14485 pl-60 pr-30 py-96 */}
      <div className="hidden tablet:block relative rounded-3xl overflow-hidden pl-[3.75rem] pr-[1.875rem] py-[6rem]">
        <div className="absolute inset-0">
          <Image src="/images/home/cta-banner.jpg" alt="" fill className="object-cover" />
          <div aria-hidden className="paper-overlay" />
          <div
            className="absolute inset-0"
            style={{ backgroundImage: 'linear-gradient(218deg, rgb(var(--overlay-dark) / 0.1) 26.6%, rgb(var(--overlay-dark) / 0.25) 72.5%)' }}
          />
        </div>
        <div className="relative z-10 flex gap-[1.875rem] items-start">
          <div className="text-white shrink-0">
            <p className="text-body-m font-gothic font-medium mb-2">お問い合わせ</p>
            <p
              className="font-mincho text-heading-32 whitespace-nowrap"
              style={{ fontFeatureSettings: "'palt' 1" }}
            >
              不動産に関すること、<br />
              ぜひご相談ください。
            </p>
          </div>
          <div className="flex-1 flex gap-3 justify-end">
            <CardContact href="/contact?category=buy" label="不動産をお探しの方" />
            <CardContact href="/contact?category=sell" label="不動産をお持ちの方" display="hidden tablet:flex" />
            <CardContact href="/contact" label="その他のお問い合わせ" />
          </div>
        </div>
      </div>
    </section>
  );
}

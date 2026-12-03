import type { ReactNode } from 'react';
import Arrow from '@/components/ui/interactive/Arrow';

interface LinkBannerProps {
  /** リンク先（別サイト）。別タブで開く */
  href: string;
  /** 小さい文字（例: 駐車場を借りたい） */
  label: string;
  /** 大きい文字。PC は 1 行で出す */
  title: string;
  /** SP の大きい文字。改行の位置を決めたいときに書く。省くと title */
  titleSp?: ReactNode;
  /** セクションの上下の余白。省くと駐車場バナー（ホーム・物件一覧）の余白 */
  className?: string;
}

/**
 * 別サイトへ案内する薄緑のバナー（PC・SP 兼用）。Figma 4211:10353 (PC) / 4211:10741 (SP) に準拠。
 * 駐車場バナー（ParkingBanner）と、ブログへのバナーで使う。
 * - PC: Card max-w-[40.375rem] h-[11.25rem] pt-24 pb-32 px-30、小さい文字→大きい文字の順
 * - SP: Card pt-36 pb-40 px-16 角丸12 (Figma 4470:14816)、大きい文字→小さい文字の順
 */
export default function LinkBanner({
  href,
  label,
  title,
  titleSp,
  className = 'pb-[3.75rem] tablet:py-[6rem]',
}: LinkBannerProps) {
  return (
    <section className={className}>
      <div className="px-4 tablet:px-[2.8125rem] tablet:flex tablet:justify-center">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="block bg-light-green paper-texture paper-texture-light rounded-xl tablet:rounded-[1.5rem] pt-9 pb-10 px-4 tablet:p-[1.875rem] tablet:h-[11.25rem] tablet:flex tablet:flex-col tablet:justify-center tablet:max-w-[40.375rem] tablet:w-[40.375rem] w-full group"
        >
          <div className="flex items-center tablet:items-end justify-between gap-6 tablet:gap-4">
            <div className="flex flex-col gap-2 min-w-0">
              {/* SP: タイトル先 */}
              <p
                className="tablet:hidden font-mincho text-heading-24 text-dark-green"
                style={{ fontFeatureSettings: "'palt' 1" }}
              >
                {titleSp ?? title}
              </p>
              <p className="tablet:hidden font-gothic font-medium text-body-m text-dark-green">{label}</p>

              {/* PC: サブ先 */}
              <p className="hidden tablet:block font-gothic font-medium text-body-m text-dark-green">{label}</p>
              <p
                className="hidden tablet:block font-mincho text-heading-32 text-dark-green whitespace-nowrap"
                style={{ fontFeatureSettings: "'palt' 1" }}
              >
                {title}
              </p>
            </div>
            <Arrow sizeClassName="w-11 h-11 tablet:w-12 tablet:h-12" />
          </div>
        </a>
      </div>
    </section>
  );
}

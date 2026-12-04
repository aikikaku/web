'use client';

import ButtonPrimarySp from '@/components/ui/interactive/ButtonPrimarySp';
import ButtonPrimary from '@/components/ui/interactive/ButtonPrimary';
import SliderDots from '@/components/ui/content/SliderDots';

interface Props {
  /** PC active ページ (0-indexed) */
  activePage: number;
  /** PC total ページ数 */
  totalPages: number;
  /** PC ページ移動コールバック (0-indexed) */
  onPageChange: (page: number) => void;
  /** SP 専用 active ページ (省略時は activePage) */
  spActivePage?: number;
  /** SP 専用 total ページ数 (省略時は totalPages) */
  spTotalPages?: number;
  /** SP 専用 ページ移動コールバック (省略時は onPageChange) */
  onSpPageChange?: (page: number) => void;
  /** 「すべて見る」リンク先。省略時は表示しない */
  href?: string;
  /** 「すべて見る」ラベル */
  label?: string;
  /** dark テーマ (cream text + arrow) */
  variant?: 'light' | 'dark';
}

/**
 * Figma「Navigation-Slideshow」4211:25269 コンポーネント。
 *
 * - PC: 左に「< • • • • >」(矢印 + dots + 矢印)、右に「すべて見る → (青い円)」を justify-between
 * - SP: 中央に「< • • • • >」のみ、その下に全幅「すべて見るボタン」
 *
 * ドット部分は [[SliderDots]](Figma「Slider Dots」)を内部利用。
 * 矢印アイコンは stroke 1.5 (Figma 4470:14108 / 4470:14806 Icon - 24px)。
 * 矢印・ドットは操作する部品なので、1440px 以上でレイアウトが広がっても大きさを変えない（u-fixed）。
 * MoreProperties / VoiceCarousel / PropertyCarousel など複数の carousel から再利用する想定。
 */
export default function NavigationSlideshow({
  activePage,
  totalPages,
  onPageChange,
  spActivePage,
  spTotalPages,
  onSpPageChange,
  href,
  label = 'すべて見る',
  variant = 'light',
}: Props) {
  const arrowColor = variant === 'dark' ? 'text-cream' : 'text-dark-green';
  // ホバー時は青ではなく、押せない時（Disabled）と同じグレー（20%）にする（デザインレビュー wtRLpcn7wQ0J）。
  // 押せない矢印には効かせない（disabled の 20% と重なると 4% になり、ほぼ見えなくなる）
  const arrowHover = variant === 'dark' ? 'enabled:hover:text-cream/20' : 'enabled:hover:text-dark-green/20';

  // SP は専用 props があればそれを使い、なければ PC と同じ
  const spActive = spActivePage ?? activePage;
  const spTotal = spTotalPages ?? totalPages;
  const spChange = onSpPageChange ?? onPageChange;

  const handlePrev = () => onPageChange(Math.max(0, activePage - 1));
  const handleNext = () => onPageChange(Math.min(totalPages - 1, activePage + 1));
  const handleSpPrev = () => spChange(Math.max(0, spActive - 1));
  const handleSpNext = () => spChange(Math.min(spTotal - 1, spActive + 1));

  return (
    <>
      {/* PC ナビ: 矢印 + dots(左) + すべて見る(右) を justify-between */}
      <div className="hidden tablet:flex items-center justify-between">
        {totalPages > 1 ? (
          <div className="u-fixed flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrev}
              disabled={activePage === 0}
              aria-label="前へ"
              className={`size-6 inline-flex items-center justify-center ${arrowColor} transition-colors ${arrowHover} disabled:opacity-20 disabled:cursor-not-allowed`}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <SliderDots
              count={totalPages}
              activeIndex={activePage}
              onDotClick={onPageChange}
              size="md"
              variant={variant}
              labelPrefix="ページ"
            />
            <button
              type="button"
              onClick={handleNext}
              disabled={activePage >= totalPages - 1}
              aria-label="次へ"
              className={`size-6 inline-flex items-center justify-center ${arrowColor} transition-colors ${arrowHover} disabled:opacity-20 disabled:cursor-not-allowed`}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M9 6L15 12L9 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        ) : (
          <div />
        )}
        {href && (
          <ButtonPrimary href={href} label={label} color={variant === 'dark' ? 'cream' : 'dark-green'} />
        )}
      </div>

      {/* SP ナビ: 中央 dots + その下に全幅「すべて見るボタン」 */}
      <div className="tablet:hidden">
        {spTotal > 1 && (
          <div className="flex items-center justify-center pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSpPrev}
                disabled={spActive === 0}
                aria-label="前へ"
                className={`size-6 inline-flex items-center justify-center ${arrowColor} disabled:opacity-50`}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <SliderDots
                count={spTotal}
                activeIndex={spActive}
                onDotClick={spChange}
                size="sm"
                variant={variant}
              />
              <button
                type="button"
                onClick={handleSpNext}
                disabled={spActive >= spTotal - 1}
                aria-label="次へ"
                className={`size-6 inline-flex items-center justify-center ${arrowColor} disabled:opacity-50`}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path d="M9 6L15 12L9 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        )}
        {href && (
          <div className="mt-8">
            <ButtonPrimarySp href={href} label={label} />
          </div>
        )}
      </div>
    </>
  );
}

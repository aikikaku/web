import { Story } from '@/types/microcms';
import StoryCarousel from '@/components/home/StoryCarousel';
import { toCardStory } from '@/lib/storyDisplay';
import CardStory from '@/components/ui/card/CardStory';
import ButtonPrimary from '@/components/ui/interactive/ButtonPrimary';

interface Props {
  /** 表示するストーリー一覧 */
  stories: Story[];
  /** 上見出し ("物件のその後のはなし" / "暮らしを知る" 等) */
  title: string;
  /** 「すべて見る」リンク先。デフォルト /stories */
  href?: string;
  /** 配色テーマ。dark-green 背景 (light text) を使う場合は "dark" */
  variant?: 'light' | 'dark';
}

/**
 * 物件詳細でも /for-customer (暮らしを知る) でも /for-owner (物件のその後のはなし) でも使う、
 * ストーリーセクション (Figma 4211:11931)。
 *
 * - SP: StoryCarousel (横スクロール peek + dots/矢印 + すべて見るボタン)
 * - PC: 3 列グリッド + 右下「すべて見る」リンク
 * - dark variant では背景 dark-green に対して text-cream / accent-blue 円ボタンを使う
 */
export default function StorySection({
  stories,
  title,
  href = '/stories',
  variant = 'dark',
}: Props) {
  if (stories.length === 0) return null;

  const isDark = variant === 'dark';
  const sectionBg = isDark ? 'bg-dark-green' : 'bg-cream';
  const titleColor = isDark ? 'text-cream' : 'text-dark-green';

  return (
    // Figma 4470:15578 (PC: pt96 / pb64) / 4470:16030 (SP: py60)
    <section className={`${sectionBg} py-[3.75rem] tablet:pt-24 tablet:pb-16`}>
      <div className="px-4 tablet:px-[4.6875rem] max-w-[90rem] mx-auto mb-8 tablet:mb-16">
        <h2
          // Figma sub-heading: SP 24px (JP/H4) / PC 32px (JP/H3)
          className={`font-mincho text-heading-24 tablet:text-heading-32 ${titleColor}`}
          style={{ fontFeatureSettings: "'palt' 1" }}
        >
          {title}
        </h2>
      </div>

      {/* SP: StoryCarousel (variant に応じて nav 配色を切替) */}
      <StoryCarousel stories={stories.map(toCardStory)} href={href} variant={variant} />

      {/* PC: 3 列グリッド + 右下「すべて見る」 */}
      <div className="hidden tablet:block px-[4.6875rem] max-w-[90rem] mx-auto">
        <div className="grid grid-cols-3 gap-[1.875rem] mb-16">
          {stories.map((story) => (
            <CardStory key={story.id} story={story} size="s" variant={variant} />
          ))}
        </div>
        <div className="flex items-center justify-end">
          <ButtonPrimary href={href} label="すべて見る" color={isDark ? 'cream' : 'dark-green'} />
        </div>
      </div>
    </section>
  );
}

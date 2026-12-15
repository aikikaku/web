import Link from 'next/link';
import { Story } from '@/types/microcms';
import CmsImage from '@/components/common/CmsImage';
import { BookIcon } from '@/components/ui/icons/icons';
import { imageSizes } from '@/lib/breakpoints';

const categoryLabels: Record<string, string> = {
  daily: '日々のこと',
  regional: '地域のこと',
  property: '物件のつづき',
};

function getCategoryLabel(category?: string): string {
  return (category && categoryLabels[category]) || '日々のこと';
}

interface CardStoryProps {
  story: Story;
  size?: 'l' | 'm' | 's';
  variant?: 'light' | 'dark';
}

const sizeConfig = {
  // タイトルは 24px（Figma は 32px だが、大きいため 24px に統一。デザインレビュー 4FAsOLCbitTx）
  l: { imageAspect: 'aspect-[410/308]', imageR: 'rounded-[1.5rem]', titleSize: 'text-heading-24', width: 'w-full' },
  s: { imageAspect: 'aspect-[4/3]', imageR: 'rounded-2xl', titleSize: 'text-heading-24', width: 'w-full' },
};

// Button-secondary (Figma 4470:14103 / 4470:14105): 左右 24px (px-12 + State-layer px-12)、アイコン↔文字 4px。
// 中身の幅で揃え、文字は中央に置く（デザインレビュー qs-GUVlUIeD3）。
// self-start: card-story-m は縦並びの flex の中に置くため、指定しないと列の幅いっぱいに伸びて大カードのボタンと幅が揃わない
function ReadStoryButton({ isDark }: { isDark: boolean }) {
  return (
    <span
      className={`btn-cta self-start ${
        isDark ? 'border border-white rounded-full font-gothic font-medium text-white hover:opacity-70' : 'btn-outline-fill'
      }`}
    >
      {/* 本のアイコンは中央の折り目だけが下に出ていて、文字より約 1px 上に見えるので下げる */}
      <BookIcon className="shrink-0 translate-y-px" />
      ストーリーを読む
    </span>
  );
}

export default function CardStory({ story, size = 's', variant = 'light' }: CardStoryProps) {
  const isDark = variant === 'dark';
  const regionNames = story.regions?.map((r) => r.name).join('・');

  // card-story-m (Figma 4211:24944): 画像左(264×352)+テキスト右の横並びレイアウト。
  // l/sの縦積みレイアウトとは構造自体が異なるため別分岐にしている。
  if (size === 'm') {
    return (
      <Link href={`/stories/${story.id}`} className="flex gap-[1.875rem] group">
        <div className="relative w-[16.5rem] h-[22rem] shrink-0 overflow-hidden rounded-2xl img-skeleton">
          <CmsImage
            image={story.thumbnail}
            alt={story.title}
            fill
            className="object-cover transition-transform duration-[800ms] group-hover:scale-[1.02]"
            sizes="(min-width: 1440px) 18.33vw, 264px"
          />
        </div>
        <div className="flex flex-col gap-6 flex-1 min-w-0">
          <div className="flex flex-col gap-4">
            <div className="flex gap-3 items-center">
              <span className="tag">{getCategoryLabel(story.category)}</span>
              {regionNames && (
                <span className={`font-gothic font-medium text-body-s ${isDark ? 'text-white/80' : 'text-dark-green'}`}>
                  {regionNames}
                </span>
              )}
            </div>
            <h4
              className={`font-mincho text-heading-24 line-clamp-2 ${isDark ? 'text-white' : 'text-dark-green'}`}
              style={{ fontFeatureSettings: "'palt' 1" }}
            >
              {story.title}
            </h4>
          </div>
          <ReadStoryButton isDark={isDark} />
        </div>
      </Link>
    );
  }

  const cfg = sizeConfig[size];

  return (
    <Link href={`/stories/${story.id}`} className={`block group ${cfg.width}`}>
      {/* Image */}
      <div className={`${cfg.imageAspect} relative overflow-hidden img-skeleton ${cfg.imageR}`}>
        <CmsImage
          image={story.thumbnail}
          alt={story.title}
          fill
          className="object-cover transition-transform duration-[800ms] group-hover:scale-[1.02]"
          sizes={imageSizes({ wide: '44.86vw', pc: '646px', sp: '100vw' })}
        />
      </div>

      {/* Content below image */}
      <div className="pt-[1.875rem] px-3">
        {/* Tags */}
        <div className="flex gap-3 items-center mb-4">
          <span className="tag">
            {getCategoryLabel(story.category)}
          </span>
          {regionNames && (
            <span className={`font-gothic font-medium text-body-s ${isDark ? 'text-white/80' : 'text-dark-green'}`}>
              {regionNames}
            </span>
          )}
        </div>

        {/* Title */}
        <h3
          className={`font-mincho ${cfg.titleSize} line-clamp-2 ${
            isDark ? 'text-white' : 'text-dark-green'
          }`}
          style={{ fontFeatureSettings: "'palt' 1" }}
        >
          {story.title}
        </h3>

        {/* Button: card-story-s (PC 小カード) は「ストーリーを読む」ボタンを表示しない */}
        {size !== 's' && (
          <div className="mt-6">
            <ReadStoryButton isDark={isDark} />
          </div>
        )}
      </div>
    </Link>
  );
}

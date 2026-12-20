import { getProperties, getStories, getLatestCustomerVoices, getLatestNews } from '@/lib/microcms/queries';
import { toNewsItem } from '@/lib/news';
import NewsAccordion from '@/components/home/NewsAccordion';
import { HERO_SETS } from '@/lib/heroSets';
import CardProperty from '@/components/ui/card/CardProperty';
import VoiceCarousel from '@/components/home/VoiceCarousel';
import PropertyCarousel from '@/components/home/PropertyCarousel';
import StoryCarousel from '@/components/home/StoryCarousel';
import CardStory from '@/components/ui/card/CardStory';
import HeroSlideshowSP from '@/components/home/HeroSlideshowSP';
import { HeroSetProvider, HeroSetSlot } from '@/components/home/HeroSets';
import ButtonPrimary from '@/components/ui/interactive/ButtonPrimary';
import Arrow from '@/components/ui/interactive/Arrow';
import MoreLinkButton from '@/components/ui/interactive/MoreLinkButton';
import ParkingBanner from '@/components/common/ParkingBanner';
import Reveal from '@/components/common/Reveal';
import ServiceCTA from '@/components/ui/card/ServiceCTA';
import Link from 'next/link';
import Image from 'next/image';
import { homeMetadata } from '@/lib/pageMetadata';
import { websiteJsonLd, serializeJsonLd } from '@/lib/jsonLd';
import { imageSizes } from '@/lib/breakpoints';
import { toCardProperty } from '@/lib/propertyDisplay';
import { toCardStory } from '@/lib/storyDisplay';
import { excludeDocsOnlyProperties } from '@/lib/webListing';

export const metadata = homeMetadata;

export const revalidate = 3600;

export default async function HomePage() {
  const newProperties = await getProperties({
    limit: 6,
    filters: '(status[contains]available[or]status[contains]negotiating)',
    orders: '-publishedAt',
  }).catch(() => ({ contents: [], totalCount: 0, offset: 0, limit: 6 }));
  const latestProperties = excludeDocsOnlyProperties(newProperties.contents);

  const latestStories = await getStories({
    limit: 3,
    orders: '-publishedAt',
  }).catch(() => ({ contents: [], totalCount: 0, offset: 0, limit: 3 }));

  const voices = await getLatestCustomerVoices()
    .catch(() => ({ contents: [], totalCount: 0, offset: 0, limit: 5 }));

  // お知らせ（microCMS の news）。無い時はお知らせ欄を出さない
  const news = (await getLatestNews().catch(() => [])).map(toNewsItem);

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(websiteJsonLd()) }} />
      {/* ヒーローセクション */}
      <section className="bg-cream overflow-hidden relative">
        {/* PC の3枠は HERO_SETS のセット単位でまとめて切り替わる（各枠は画像 or 動画） */}
        <HeroSetProvider sets={HERO_SETS}>
          {/* SP〜ラップトップ(〜1439px): テキスト上 → スライドショー画像（縦積みで重なり無し #40）。
              1440px 以上でのみ下の absolute 配置レイアウトを使う */}
          {/* スマホの横向きは、見出しを左・写真を右に並べ、写真を画面の高さに収める。
              折りたたみを開いた画面など、幅 768px 以上・高さ 500px 以上の横長の画面は PC のレイアウト（postcss/pc-breakpoint.cjs） */}
          <div className="flex flex-col gap-8 pt-12 tablet:pt-14 px-4 tablet:px-[4.6875rem] max-w-[90rem] mx-auto tablet:hidden sp-landscape:flex-row sp-landscape:items-center sp-landscape:pt-4">
            <div className="pl-4 tablet:pl-0 sp-landscape:shrink-0">
              <h1 className="font-mincho text-[2rem] tablet:text-[3rem] leading-[1.5] tracking-[0.08rem] tablet:tracking-[0.14rem] text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
                家と街と人が<br />
                つながる、<br />
                三島の暮らし
              </h1>
            </div>
            <HeroSlideshowSP />
          </div>

          {/* PC(1440px以上): absolute配置レイアウト (1440フレーム中央寄せ + 右側画像は viewport右端アンカー)。
              1440px 未満は上の縦積みレイアウトを使うため min-[1440px] で限定 (#40) */}
          <div className="hidden tablet:block relative h-[49.875rem] w-full max-w-[90rem] mx-auto">
            <div className="absolute left-[2.8125rem] top-[3.5rem] w-[34.8125rem] h-[46.375rem] rounded-2xl overflow-hidden">
              <HeroSetSlot slot="main" alt="三島の風景" priority sizes="(min-width: 1440px) 38.68vw, 557px" />
            </div>
            <div className="absolute left-[48.0625rem] top-[19.375rem] w-[40.3125rem]">
              {/* h1 は上の SP 用の 1 つだけにする（同じ見出しが HTML に 2 つあると、ページの主題が曖昧になる）。
                  読み上げでは、こちらも見出し（レベル 1）として扱われる */}
              <p role="heading" aria-level={1} className="font-mincho font-normal text-heading-56 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
                家と街と人が<br />
                つながる、<br />
                三島の暮らし
              </p>
            </div>
          </div>
          {/* 右上画像: viewport右端アンカー (Figma: 右端から28px はみ出る) */}
          <div className="hidden tablet:block absolute right-[-1.75rem] top-[3.5rem] w-[13.75rem] h-[18.3125rem] rounded-2xl overflow-hidden">
            <HeroSetSlot slot="topRight" alt="三島の暮らし" sizes="(min-width: 1440px) 15.28vw, 220px" />
          </div>
          {/* 右下画像: viewport右端から89px (Figma: 1145+206=1351, 1440-1351=89) */}
          <div className="hidden tablet:block absolute right-[5.5625rem] top-[40.25rem] w-[12.875rem] h-[9.625rem] rounded-xl overflow-hidden">
            <HeroSetSlot slot="bottomRight" alt="三島の街並み" sizes="(min-width: 1440px) 14.31vw, 206px" />
          </div>
        </HeroSetProvider>
      </section>

      {/* アイ企画について */}
      <Reveal as="section">
        <div className="px-4 py-[3.75rem] tablet:px-[2.8125rem] tablet:py-[6rem] max-w-[90rem] mx-auto">
          <div className="flex flex-col tablet:flex-row items-start tablet:items-center justify-between">
            {/* テキスト */}
            <div className="tablet:w-[38.5rem]">
              <div className="flex flex-col gap-8 tablet:gap-16 tablet:pl-[1.875rem]">
                <div className="flex flex-col gap-4 tablet:gap-12">
                  <div className="flex flex-col gap-2">
                    <p className="text-body-m font-gothic font-medium text-dark-green">
                      アイ企画について
                    </p>
                    <h2 className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
                      私たちは、「つくる」<br />
                      不動産会社です。
                    </h2>
                  </div>
                  {/* Figma 4470:14078 (PC) / 4470:14751 (SP): 4文それぞれで改行 */}
                  <p className="text-body-m tablet:text-[1.125rem] font-gothic font-medium text-dark-green leading-[2] tablet:leading-[1.8] tablet:w-[29.3125rem]">
                    昭和61年、三島市加茂の住宅街に、不動産屋の店舗兼住宅を構えました。<br />
                    ここにいると、町の人の顔が見え、声が聞こえます。<br />
                    地域と日々関わりながら、暮らしの視点で、このまちの魅力と住まいの価値をていねいに伝えていく。<br />
                    そうして、地域の環境を「ともにつくる」ことが私たちの仕事です。
                  </p>
                </div>

                {/* 画像 (1440px 未満: テキストの下に表示) */}
                <div className="w-full tablet:hidden">
                  {/* Figma 4470:14753 のトリミング（元画像 about.jpg 2000×3000 と同一ファイル）を
                      absolute の % 指定で再現: w 108.94% / h 218.28% / left -4.47% / top -74.5% */}
                  <div className="relative h-[16.75rem] rounded-2xl overflow-hidden">
                    <div
                      className="absolute"
                      style={{ width: '108.94%', height: '218.28%', left: '-4.47%', top: '-74.5%' }}
                    >
                      <Image
                        src="/images/home/about.jpg"
                        alt="アイ企画スタッフ"
                        fill
                        className="object-cover"
                        sizes={imageSizes({ pc: '0px', sp: '110vw' })}
                      />
                    </div>
                  </div>
                </div>

                {/* SP: フル幅青ボタン / PC: テキスト+矢印（右寄せ） */}
                <div className="tablet:hidden">
                  <MoreLinkButton href="/about" mode="sp" />
                </div>
                <div className="hidden tablet:flex tablet:justify-end">
                  <MoreLinkButton href="/about" mode="pc" pcColor="dark-green" />
                </div>
              </div>
            </div>

            {/* 画像 (1440px 以上: 右カラムに表示) */}
            <div className="hidden tablet:block w-[34.8125rem] shrink-0">
              {/* Figma 4470:14082 のトリミング（元画像 about.jpg と同一ファイル）を % 指定で再現:
                  w 141.78% / h 159.64% / left -19.64% / top -34.56% */}
              <div className="relative h-[46.375rem] rounded-2xl overflow-hidden">
                <div
                  className="absolute"
                  style={{ width: '141.78%', height: '159.64%', left: '-19.64%', top: '-34.56%' }}
                >
                  <Image
                    src="/images/home/about.jpg"
                    alt="アイ企画スタッフ"
                    fill
                    className="object-cover"
                    sizes="(min-width: 1440px) 54.86vw, 790px"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      {/* 不動産サービスリンク */}
      <Reveal>
        <ServiceCTA parallax />
      </Reveal>

      {/* 新着物件セクション */}
      <section className="bg-cream pt-[3.75rem] pb-[3.75rem] tablet:pt-[6rem] tablet:pb-0">
        <div className="px-4 tablet:px-[4.6875rem] max-w-[90rem] mx-auto">
          <Reveal className="flex flex-col gap-2 mb-8 tablet:mb-[6rem]">
            <p className="text-body-m font-gothic font-medium text-dark-green">
              新着物件
            </p>
            <h2 className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
              今日の出会いを、<br className="tablet:hidden" />さがしに
            </h2>
          </Reveal>
        </div>

        {latestProperties.length > 0 && (
          <>
            {/* SP: スライドショー（dots+arrows付き） */}
            <PropertyCarousel properties={latestProperties.slice(0, 6).map(toCardProperty)} />

            {/* PC: 3列グリッド (stagger フェードイン) */}
            <div className="hidden tablet:block max-w-[90rem] mx-auto px-[4.6875rem]">
              <div className="grid grid-cols-3 gap-x-[1.875rem] gap-y-[6rem]">
                {latestProperties.slice(0, 6).map((property, i) => (
                  <Reveal key={property.id} delayMs={(i % 3) * 120}>
                    <CardProperty property={property} />
                  </Reveal>
                ))}
              </div>
            </div>
          </>
        )}

        {/* PC: すべて見る */}
        <div className="hidden tablet:flex items-center justify-end mt-[6rem] max-w-[90rem] mx-auto px-[4.6875rem]">
          <ButtonPrimary href="/properties" />
        </div>
      </section>

      {/* 駐車場セクション */}
      <Reveal>
        <ParkingBanner />
      </Reveal>

      {/* ストーリーセクション - 暮らしを知る */}
      <section className="bg-cream pt-0 pb-[3.75rem] tablet:py-[6rem]">
        <div className="px-4 tablet:px-[4.6875rem] max-w-[90rem] mx-auto">
          <Reveal className="flex flex-col gap-2 mb-8 tablet:mb-[6rem]">
            <p className="text-category-2 font-gothic font-medium text-dark-green">
              暮らしを知る
            </p>
            <h2 className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
              三島の暮らしに、<br className="tablet:hidden" />ふれる・深まる。
            </h2>
          </Reveal>
        </div>

        {latestStories.contents.length > 0 ? (
          <>
            {/* SP: スライドショー */}
            <StoryCarousel stories={latestStories.contents.map(toCardStory)} />


            {/* PC: 左に大カード + 右に中カード2枚。固定幅(646+117+558)が約1471px必要なため
                1440px 未満では下の SP カルーセルを使い、横溢れ(#2)を防ぐ。
                max-w-[90rem] mx-auto で見出しと中央位置を揃える(#76 左寄り解消) */}
            <Reveal className="hidden tablet:block px-[4.6875rem] max-w-[90rem] mx-auto">
              <div className="flex gap-[7.3125rem]">
                {/* 左: 大きなストーリーカード */}
                {latestStories.contents[0] && (
                  <div className="w-[40.375rem] shrink-0">
                    <CardStory story={latestStories.contents[0]} size="l" />
                  </div>
                )}

                {/* 右: 中サイズカード2枚 */}
                <div className="flex flex-col gap-[6rem] w-[34.875rem]">
                  {latestStories.contents.slice(1, 3).map((story) => (
                    <CardStory key={story.id} story={story} size="m" />
                  ))}
                </div>
              </div>
            </Reveal>
          </>
        ) : (
          <p className="text-center text-gray-400 py-12">
            ストーリーはまだありません
          </p>
        )}

        {/* PC: すべて見る */}
        <div className="hidden tablet:flex items-center justify-end mt-[6rem] max-w-[90rem] mx-auto px-[4.6875rem]">
          <ButtonPrimary href="/stories" />
        </div>
      </section>

      {/* お客様の声セクション */}
      {voices.contents.length > 0 && (
        <Reveal as="section" className="bg-light-green paper-texture paper-texture-light py-[3.75rem] tablet:pt-[6rem] tablet:pb-16">
          <div className="px-4 tablet:px-[4.6875rem] max-w-[90rem] mx-auto">
            <div className="mb-8 tablet:mb-16">
              <h3 className="font-mincho text-[1.5rem] tablet:text-[2rem] leading-[1.5] tracking-[0.06rem] tablet:tracking-[0.08rem] text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
                お客様の声
              </h3>
            </div>
          </div>
          <VoiceCarousel voices={voices.contents} />
        </Reveal>
      )}

      {/* お知らせセクション（Figma PC 4470:14109 / SP 4470:14832） */}
      {news.length > 0 && (
        <Reveal as="section" className="py-[3.75rem] tablet:py-[6rem]">
          <div className="px-4 tablet:px-[4.6875rem] max-w-[90rem] mx-auto">
            <div className="flex flex-col tablet:flex-row gap-8 tablet:gap-[5.5rem]">
              <div className="tablet:w-[25.625rem] shrink-0">
                {/* SP も sub-heading-1 (32px) (Figma 4470:14834 / PC 4470:14110) */}
                <h2 className="font-mincho text-[2rem] leading-[1.5] tracking-[0.08rem] text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
                  お知らせ
                </h2>
              </div>
              <NewsAccordion items={news} />
            </div>
          </div>
        </Reveal>
      )}

      {/* CTAバナー。お知らせが無い時は、上にお知らせ欄の下の余白と同じ余白を取る（Figma ではお知らせ欄の直後に置く） */}
      <Reveal as="section" className={`px-4 tablet:px-[2.8125rem] ${news.length > 0 ? '' : 'pt-[3.75rem] tablet:pt-[6rem] '}pb-[7.5rem] tablet:pb-36 max-w-[90rem] mx-auto`}>
        {/* SP版 */}
        <div className="tablet:hidden relative rounded-2xl overflow-hidden h-[26.5625rem] flex flex-col justify-between pt-8 pb-[3.75rem] px-4">
          <div className="absolute inset-0">
            <Image
              src="/images/home/cta-banner.jpg"
              alt=""
              fill
              className="object-cover"
            />
            <div aria-hidden className="paper-overlay" />
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: 'linear-gradient(-46deg, rgb(var(--overlay-dark) / 0.1) 0%, rgb(var(--overlay-dark) / 0.25) 87%)',
              }}
            />
          </div>
          <div className="relative z-10 text-white">
            <p className="text-body-s font-gothic font-medium mb-2">お問い合わせ</p>
            <p className="font-mincho text-heading-24" style={{ fontFeatureSettings: "'palt' 1" }}>
              不動産に関すること、<br />
              ぜひご相談ください。
            </p>
          </div>
          <div className="relative z-10">
            <Link
              href="/contact"
              className="btn-label-fix flex items-center justify-center w-full h-12 rounded-full bg-cream/95 border border-cream shadow-[0_0_16px_rgba(0,0,0,0.16)] font-gothic font-medium text-base text-dark-green hover:opacity-70 transition-opacity"
            >
              不動産に関するご相談はこちら
            </Link>
          </div>
        </div>

        {/* PC版 */}
        <div className="hidden tablet:block relative rounded-3xl overflow-hidden px-[1.875rem] py-[6rem]">
          <div className="absolute inset-0">
            <Image
              src="/images/home/cta-banner.jpg"
              alt=""
              fill
              className="object-cover"
            />
            <div aria-hidden className="paper-overlay" />
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: 'linear-gradient(218deg, rgb(var(--overlay-dark) / 0.1) 26.6%, rgb(var(--overlay-dark) / 0.25) 72.5%)',
              }}
            />
          </div>
          <div className="relative z-10 flex gap-[1.875rem] items-start">
            {/* 左余白: カード padding 30px + この pl で合計60pxにする（旧 pl-[3.75rem] は合計90pxだった）(#30) */}
            <div className="text-white shrink-0 pl-[1.875rem]">
              <p className="text-body-m font-gothic font-medium mb-2">お問い合わせ</p>
              <p className="font-mincho text-heading-32 whitespace-nowrap" style={{ fontFeatureSettings: "'palt' 1" }}>
                不動産に関すること、<br />
                ぜひご相談ください。
              </p>
            </div>
            <div className="flex-1 flex gap-3 justify-end">
              <Link
                href="/contact"
                className="group bg-cream/95 rounded-3xl px-[1.875rem] pt-10 pb-[1.875rem] text-center w-[16.5rem] flex flex-col items-center gap-[1.875rem]"
              >
                <span className="font-gothic font-medium text-category-2 text-dark-green">
                  不動産に関する<br />ご相談はこちら
                </span>
                <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  );
}

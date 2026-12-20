import { getProperties, getLatestCustomerVoices, getStories } from '@/lib/microcms/queries';
import MoreProperties from '@/components/property/MoreProperties';
import VoiceCarousel from '@/components/home/VoiceCarousel';
import StorySection from '@/components/story/StorySection';
import FaqSection from '@/components/ui/content/FaqSection';
import ContactCtaBanner from '@/components/ui/card/ContactCtaBanner';
import Reveal from '@/components/common/Reveal';
import LinkBanner from '@/components/common/LinkBanner';
import ParallaxLayer from '@/components/common/ParallaxLayer';
import CardArrowFlow from '@/components/ui/content/CardArrowFlow';
import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/pageMetadata';
import Breadcrumb from '@/components/ui/navigation/Breadcrumb';
import { SITE_URL, NAKABITO_URL, BLOG_URL } from '@/lib/site';
import { serializeJsonLd } from '@/lib/jsonLd';
import { toCardProperty } from '@/lib/propertyDisplay';
import { excludeDocsOnlyProperties } from '@/lib/webListing';

export const metadata: Metadata = pageMetadata({
  title: '不動産をお探しの方へ',
  description:
    '不動産の購入・賃貸をお考えの方へ。静岡県三島市のアイ企画が、ご相談からご提案・ご内見・ご契約・ご入居までの流れと、諸経費・住宅ローン・災害リスクなどのよくある質問をご案内します。',
  path: '/for-customer',
});

export const revalidate = 3600;

const steps = [
  {
    title: 'ご相談',
    desc: 'まずはメール・お電話・ご来店などで、お客様の想いやお探しの条件などご相談ください。',
  },
  {
    title: 'ご提案',
    desc: 'お客様のご要望に合わせた、最適な物件をご提案いたします。物件を探す上で、地域選びがとても重要だと考えています。\n物件のご紹介と併せて、地域の特色や周辺環境、内見時、確認するポイント等、ご説明させて頂きます。',
  },
  {
    title: 'ご内見',
    desc: '実際に物件をご案内し、ご内見いただきます。現地では災害リスクや建築面の確認、リフォームや融資の相談も可能です。\n将来の資産価値・売却を見据え、専門的な視点から丁寧にご案内いたします。',
  },
  {
    title: 'ご契約',
    desc: '気に入った物件が見つかりましたら、申込と契約のご案内に進みます。\nご契約前には時間をかけて内容をご説明し、安心してご判断いただけるよう努めます。ご希望に応じて、近隣環境の確認や補助金、住宅調査などもサポートいたします。',
  },
  {
    title: 'ご入居',
    desc: '契約後にご入居です。お引越しの見積や火災保険の手続きなど新生活のご準備もお手伝いいたします。\nご入居後、私たちのコンポスト活動にご参加いただける方へ、コンポストをお渡しさせて頂きます。',
  },
];

const features = [
  {
    image: '/images/for-customer/tsumugi.jpg',
    imageSp: '/images/for-customer/tsumugi-sp.jpg',
    title: 'アイ企画の紡ぐ家づくり',
    body: 'これからはじまる家づくり、その一コマ一コマを思い出に残してみませんか。\nアイ企画では、『紡ぐ家づくり』と題して、その大切な一瞬を残す為にフィルムカメラによる撮影サービスを行なっています。\n土地のお引渡し、建築の地鎮祭、建築途中の様子、完成写真等をフォトグラファーがフィルムカメラで撮影しお子様や、大切な方へ思いを紡ぐお手伝いをします',
    activities: [
      {
        title: '「紡ぐ家づくり」撮影サービス',
        desc: '仲人のフォトグラファー宮﨑美咲さんとともにご新居に伺い、撮影いたします。右記リンクより仲人をご覧いただけます。',
        link: { label: '仲人 NAKA-BITO', href: NAKABITO_URL, external: true },
      },
    ],
  },
  {
    image: '/images/for-customer/community.jpg',
    imageSp: '/images/for-customer/community-sp.jpg',
    title: '地域づくりへの取り組み',
    body: '家を買おうと考えたとき、まず住宅メーカーや展示場に足を運ぶ人が多いと思います。\n\nでも、暮らしは家だけで完結するのではなく地域の一部。\nまずは、その地域の特徴をよく理解している不動産屋を訪ねてみてください。\n私たちは、同じ地域に住む住民として、日頃から地域の人たちと関わることで、いざというときに頼れる存在でありたいと思っています。',
    activities: [
      {
        title: '仲人の運営',
        desc: 'この土地で暮らす人の想いと、この土地に興味を持ってくれた方々とを繋ぐメディアの運営',
        link: { label: '仲人 NAKA-BITO', href: NAKABITO_URL, external: true },
      },
      {
        title: 'コンポスト活動',
        desc: '地域の方々と、生ゴミから肥料を作り、農作物を収穫する取り組み',
      },
      {
        title: '地域のマルシェ開催',
        desc: '近隣住民、同世代住民、子育て家庭との交流の場の創出',
      },
      {
        title: '空き家管理',
        desc: 'ご依頼のあった空き家の定期パトロールを行なっています。',
      },
    ],
  },
];

export default async function ForCustomerPage() {
  const [properties, voices, stories] = await Promise.all([
    getProperties({ limit: 6, filters: 'status[contains]available', orders: '-publishedAt' })
      .catch(() => ({ contents: [], totalCount: 0, offset: 0, limit: 6 })),
    getLatestCustomerVoices()
      .catch(() => ({ contents: [], totalCount: 0, offset: 0, limit: 5 })),
    getStories({ limit: 3 })
      .catch(() => ({ contents: [], totalCount: 0, offset: 0, limit: 3 })),
  ]);
  const listedProperties = excludeDocsOnlyProperties(properties.contents);

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'ホーム', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: '不動産をお探しの方へ' },
            ],
          }),
        }}
      />
      <Breadcrumb items={[{ label: 'アイ企画を知る' }, { label: '不動産をお探しの方へ' }]} />

      {/* ヒーロー (Figma 4211:11400 PC = 1440×784, Figma 4211:11782 SP).
          PC: outer margin なし。text frame at x=75, image at x=720-1395 (右 45px gap)
          → 親 section に padding なし、text col に tablet:pl-[4.6875rem]、image col は flush right
          SP (Figma 4470:15937): 見出しと画像の間 32、画像は 358×358 (r24) の正方形。SP 専用トリミング hero-sp.jpg */}
      {/* スマホの横向きは、見出しを左・写真を右に並べ、写真を正方形のまま画面の高さに収める（デザインレビュー 2026-12-15）。
          折りたたみを開いた画面など、幅 768px 以上・高さ 500px 以上の横長の画面は PC のレイアウト（postcss/pc-breakpoint.cjs） */}
      <section className="pb-[3.75rem] tablet:pb-24 pt-[3.75rem] tablet:pt-12 sp-landscape:pt-6 sp-landscape:pb-10 max-w-[90rem] mx-auto">
        <div className="flex flex-col tablet:flex-row sp-landscape:flex-row items-stretch tablet:items-center sp-landscape:items-center gap-8 tablet:gap-[1.875rem]">
          <div className="flex-1 flex items-start tablet:items-center px-4 tablet:pl-[4.6875rem] tablet:pr-0">
            <h1 className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green text-left" style={{ fontFeatureSettings: "'palt' 1" }}>
              不動産を<br className="tablet:hidden" />お探しの方へ
            </h1>
          </div>
          <div className="w-full px-4 tablet:px-0 tablet:w-[42.1875rem] tablet:mr-[2.8125rem] sp-landscape:w-auto sp-landscape:pl-0 shrink-0">
            <div className="relative aspect-square tablet:aspect-auto tablet:h-[40rem] sp-landscape:size-[max(12rem,calc(100svh_-_10rem))] rounded-3xl overflow-hidden">
              <Image
                src="/images/for-customer/hero-sp.jpg"
                alt="不動産をお探しの方へ"
                fill
                className="object-cover tablet:hidden"
                priority
                sizes="100vw"
              />
              <Image
                src="/images/for-customer/hero.jpg"
                alt="不動産をお探しの方へ"
                fill
                className="object-cover hidden tablet:block"
                priority
                sizes="(min-width: 1440px) 46.88vw, 675px"
              />
            </div>
          </div>
        </div>
      </section>

      {/* まずはご相談 (Figma PC 4470:15544 = 1440×720 / SP 4470:15941)。
          SP は背景写真のトリミングとグラデーションが PC と異なる (section-bg-sp.jpg) */}
      <Reveal as="section" className="relative overflow-hidden tablet:min-h-[45rem] tablet:flex tablet:items-center">
        <ParallaxLayer>
          <Image
            src="/images/for-customer/section-bg-sp.jpg"
            alt=""
            fill
            className="object-cover tablet:hidden"
            sizes="100vw"
          />
          <Image
            src="/images/for-customer/section-bg.jpg"
            alt=""
            fill
            className="object-cover hidden tablet:block"
          />
          <div
            className="absolute inset-0 tablet:hidden"
            style={{
              backgroundImage: 'linear-gradient(-46.15deg, rgb(var(--overlay-dark) / 0.25) 3.3%, rgb(var(--overlay-dark) / 0.4) 95%)',
            }}
          />
          <div
            className="absolute inset-0 hidden tablet:block"
            style={{
              backgroundImage: 'linear-gradient(243deg, rgb(var(--overlay-dark) / 0.15) 21.5%, rgb(var(--overlay-dark) / 0.4) 80.4%)',
            }}
          />
        </ParallaxLayer>
        <div className="relative px-4 tablet:px-[4.6875rem] max-w-[90rem] mx-auto py-[3.75rem] tablet:py-24 w-full">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-2 text-cream">
              <p className="font-gothic font-medium text-body-m">
                不動産をお探しですか？
              </p>
              <h2 className="font-mincho text-heading-32 tablet:text-heading-48 text-cream" style={{ fontFeatureSettings: "'palt' 1" }}>
                まずはご相談ください。
              </h2>
            </div>
            <div className="font-gothic font-medium text-body-m tablet:text-body-l text-cream">
              <p>あなたの想いを聞かせてください。どんな暮らしをしたいか、どんなお店をしたいか。</p>
              <p>私たちは、その想いを共有し、正しい情報をお伝えしながら、</p>
              <p>セカンドオピニオン的な立ち位置でお客様に最適なご提案をさせて頂きます。</p>
              <p>実は不動産会社が持つ物件の情報はどこも同じ。</p>
              <p>看板や広告に記載されている会社だけがその物件を扱えるわけではなく、どこの会社でも扱えるのです。</p>
              <p>「アイ企画」では、物件だけでなく、周辺地域の情報もご説明しながら、</p>
              <p>たくさんの不動産情報の中で、本当にお客様に適した物件をご提案いたします。</p>
            </div>
          </div>
        </div>
      </Reveal>

      {/* ご入居までの流れ (Figma SP 4211:11793 - 左寄せ) */}
      <Reveal as="section" className="bg-cream py-[3.75rem] tablet:py-24">
        <div className="page-container">
          <div className="flex flex-col gap-2 items-start tablet:items-center tablet:text-center mb-10 tablet:mb-12">
            <p className="font-gothic font-medium text-body-s tablet:text-body-m text-dark-green">
              物件サポート
            </p>
            <h2 className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
              ご入居までの流れ
            </h2>
          </div>
          <CardArrowFlow steps={steps} />
        </div>
      </Reveal>

      {/* アイ企画での物件探しの特徴 (Figma SP 4211:11803 - 左寄せ・余白調整) */}
      <Reveal as="section" className="bg-light-green paper-texture paper-texture-light py-[3.75rem] tablet:py-24">
        <div className="page-container">
          {/* Section heading */}
          <div className="flex flex-col gap-2 mb-6 tablet:mb-8">
            <p className="font-gothic font-medium text-body-s tablet:text-body-m text-dark-green">
              アイ企画の強み
            </p>
            <h2 className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
              アイ企画での<br className="tablet:hidden" />物件探しの特徴
            </h2>
          </div>
          {/* 導入文: 16px / 行間 2 (PC/SP 共通)。下余白 SP 34 (pb24 + gap10, 4470:15959) / PC 96 (4470:15557 gap96) */}
          <div className="mb-[2.125rem] tablet:mb-24">
            <p className="font-gothic font-medium text-body-m text-dark-green">
              私たちのプロセスは、お客様のニーズに合わせたサポートを提供します。
            </p>
            <p className="font-gothic font-medium text-body-m text-dark-green">
              安心して新生活をスタートできるよう、全力でお手伝いします。
            </p>
          </div>

          <div className="flex flex-col gap-[3.75rem] tablet:gap-24">
            {features.map((feature, i) => (
              <div
                key={feature.title}
                // 区切り線 rgba(42,54,59,.2)。SP (Paragraph-sp 4470:15966) は最後の活動カード（撮影サービス）の下に 64px あけて線
                // （Figma では余白が抜けていた。デザインレビュー IE5OJ4-zrcKO / IVZjock67aZw）、
                // PC (Paragraph 4470:15563) は pb96 の下に線
                className={`flex flex-col tablet:flex-row gap-8 tablet:gap-[3.625rem] items-start ${i < features.length - 1 ? 'pb-16 tablet:pb-24 border-b border-dark-green/20' : ''}`}
              >
                {/* Image (PC: テキストと 50:50, 616×461 r12 / SP: 763:508.67 r16, SP 専用トリミング) */}
                <div className="w-full tablet:flex-1 tablet:min-w-0">
                  <div className="relative aspect-[3/2] tablet:aspect-[616/461] rounded-2xl tablet:rounded-xl overflow-hidden">
                    <Image
                      src={feature.imageSp}
                      alt={feature.title}
                      fill
                      className="object-cover tablet:hidden"
                      sizes="100vw"
                    />
                    <Image
                      src={feature.image}
                      alt={feature.title}
                      fill
                      className="object-cover hidden tablet:block"
                      sizes="(min-width: 1440px) 42.78vw, 616px"
                    />
                  </div>
                </div>

                {/* Text + Activities */}
                <div className="flex-1 pt-0 tablet:pt-4">
                  {/* 本文→活動カード: SP 32 (4732:20677) / PC 48 */}
                  <div className="flex flex-col gap-8 tablet:gap-12">
                    <div className="flex flex-col gap-4">
                      <h3 className="font-mincho text-lg tablet:text-2xl tracking-[0.04em] !leading-[1.6] text-dark-green">
                        {feature.title}
                      </h3>
                      <p className="text-body-m tablet:text-body-l font-gothic font-medium text-black whitespace-pre-line">
                        {feature.body}
                      </p>
                    </div>

                    {/* Activity cards: 間隔 SP 8 / PC 16 (4715:18752) */}
                    <div className="flex flex-col gap-2 tablet:gap-4">
                      {feature.activities.map((activity) => (
                        <div
                          key={activity.title}
                          className="bg-cream rounded-2xl p-6 tablet:px-[1.875rem] tablet:pt-[1.875rem] tablet:pb-[2rem] flex flex-col gap-4"
                        >
                          <div className="flex flex-col gap-2">
                            <p className="font-gothic font-medium text-body-m tablet:text-category-2 text-dark-green">
                              {activity.title}
                            </p>
                            <p className="font-gothic font-medium text-body-s tablet:text-body-m text-black">
                              {activity.desc}
                            </p>
                          </div>
                          {activity.link && (
                            <Link
                              href={activity.link.href}
                              // Textlink: SP 12px Regular 行間1.8 (Textlink-sp) / PC 14px Medium (JP/Button S)
                              className="inline-flex items-center gap-1 self-start text-[0.75rem] leading-[1.8] font-normal tablet:text-[0.875rem] tablet:leading-none tablet:font-medium font-gothic text-dark-green hover:opacity-70 transition-opacity"
                              {...(activity.link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            >
                              {activity.link.label}
                              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-dark-green">
                                <path d="M9 6L15 12L9 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </Link>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* 物件情報 (Figma 4211:11428): /properties/[id] の「もっと物件を見る」と同パターン → MoreProperties 転用 */}
      {listedProperties.length > 0 && (
        <Reveal as="section" className="bg-cream py-[3.75rem] tablet:py-24">
          <div className="px-4 tablet:px-[4.6875rem] max-w-[90rem] mx-auto">
            {/* Figma sub-heading: SP 24px (4470:15970) / PC 32px (4470:15568)、カードまで SP 32 / PC 64 */}
            <h2 className="font-mincho text-heading-24 tablet:text-heading-32 text-dark-green mb-8 tablet:mb-16" style={{ fontFeatureSettings: "'palt' 1" }}>
              物件情報
            </h2>
            <MoreProperties properties={listedProperties.slice(0, 6).map(toCardProperty)} />
          </div>
        </Reveal>
      )}

      {/* CTA バナー (Figma 4211:11813/11873) - 共通 ContactCtaBanner */}
      <Reveal>
        <ContactCtaBanner
        bgImage="/images/for-customer/cta-banner.jpg"
        heading={<>不動産に関すること、<br />ぜひご相談ください。</>}
        ctas={[
          { label: '不動産をお探しの方', href: '/contact?category=buy' },
          { label: 'その他のお問い合わせ', href: '/contact' },
        ]}
        />
      </Reveal>

      {/* 暮らしを知る (Figma 4211:11931) - 共通 StorySection */}
      <Reveal>
        <StorySection stories={stories.contents} title="暮らしを知る" />
      </Reveal>

      {/* ブログへのバナー。「不動産をお持ちの方へ」と同じ位置（ストーリーの下）に置く。
          記事を本サイトに移すまでは、今のブログ（別サイト）へ案内する */}
      <Reveal>
        <LinkBanner
          href={BLOG_URL}
          label="アイ企画のブログ"
          title="不動産購入に関する記事"
          titleSp={<>不動産購入に<br />関する記事</>}
          className="py-[3.75rem] tablet:py-24"
        />
      </Reveal>

      {/* お客様の声 (Figma 4211:11890 / 11447) */}
      {voices.contents.length > 0 && (
        // Figma PC 4470:13405 (pt96 / pb64 / 見出し→カード 64) / SP 4470:13745 (py60 / 32)
        <Reveal as="section" className="bg-light-green paper-texture paper-texture-light py-[3.75rem] tablet:pt-24 tablet:pb-16">
          <div className="px-4 tablet:px-[4.6875rem] max-w-[90rem] mx-auto mb-8 tablet:mb-16">
            <h2 className="font-mincho text-heading-24 tablet:text-heading-32 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
              お客様の声
            </h2>
          </div>
          <VoiceCarousel voices={voices.contents} />
        </Reveal>
      )}

      {/* よくある質問 (Figma 4211:11894) - 共通 FaqSection */}
      <Reveal>
        <FaqSection
        // Figma PC 4470:15587 pb144 / SP 4470:16046 pb120 (このページではフッター直前)
        sectionPaddingClassName="pt-[3.75rem] pb-[7.5rem] tablet:pt-24 tablet:pb-36"
        items={[
          {
            question: '購入にかかる諸経費は？',
            answer: '売買代金の約8%前後が目安です。広告の金額は売主様へ支払う売買代金のみで、別途、仲介手数料（上限＝3%＋6万円＋税）、登記費用（登録免許税・司法書士報酬）、ローン関連手数料（事務手数料・保証料・印紙）などが発生します。',
          },
          {
            question: '住宅ローン（購入）や入居審査（賃貸）のポイントは？',
            answer: '購入をご検討の際は、まず事前審査で「借入可能額」と「金利タイプ（固定・変動など）」を確認します。\n賃貸の入居審査では、収入状況・勤務先、連帯保証人または保証会社の利用などが確認されます。必要書類（本人確認書類、収入証明など）を事前に整えることで、審査から契約までの手続きがスムーズに進みます。',
          },
          {
            question: '物件の災害リスクはどう確認すれば安心ですか？',
            answer: 'まずは各市・町が発行するハザードマップ（洪水・土砂災害・津波など）を確認します。ただし、地図で「指定外」でもリスクがゼロではありません。後から指定される可能性や、地盤の弱い地域もあります。物件ごとの状況（地形・標高・周辺の排水計画・過去の災害履歴など）を踏まえて個別にご説明しますので、お気軽にお尋ねください。',
          },
          {
            question: '契約後の流れは？',
            answer: '契約後は、物件の引き渡しが行われます。その後、必要な手続きを進め、住民票の移動などを行います。何か不明点があれば、いつでもご相談ください。',
          },
          {
            question: '物件の内見は？',
            answer: '物件の内見は事前に予約が必要です。実際に見てみることで、雰囲気や設備を確認できます。お気軽にお問い合わせください。',
          },
        ]}
        />
      </Reveal>

    </div>
  );
}

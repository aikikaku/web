import { getLatestCustomerVoices, getStories } from '@/lib/microcms/queries';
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

export const metadata: Metadata = pageMetadata({
  title: '不動産をお持ちの方へ',
  description:
    '不動産の売却・賃貸をお考えの方へ。静岡県三島市のアイ企画が、ご相談から査定・媒介契約・ご契約・お引渡しまでの流れと、査定の期間・売却の費用・古い家の売却などのよくある質問をご案内します。',
  path: '/for-owner',
});

export const revalidate = 3600;

const steps = [
  {
    title: 'ご相談',
    desc: 'まずはメール・お電話・ご来店などで、お客様の想いと不動産の状況などをご相談ください。',
  },
  {
    title: 'ご提案・\n査定',
    desc: '売却をご検討の方には、査定金額をご提示いたします。\nまた、そのほか物件に合った活用方法（賃貸、一時及び一部の賃貸、改修・用途の変更など）もセカンドオピニオン的な立ち位置からアドバイス・ご提案いたします。',
  },
  {
    title: '媒介契約・募集開始',
    desc: '売却・賃貸の価格や方法などが決定すれば、弊社に仲介をご依頼いただく旨の媒介契約を結び、募集を開始します。',
  },
  {
    title: 'ご契約',
    desc: 'WEBやチラシなどの告知、既存のお客様へのご提案などから買主様・借主様をお探しし、双方にご納得いただければ売買・賃貸の契約を結びます。契約前には時間をかけて、契約内容の事前説明を丁寧に行なっています。取引がはじめての方にも、安心して契約にのぞめるよう、お客様自身が納得できる場と時間を提供します。',
  },
  {
    title: 'お引渡し',
    desc: '契約終了後、買主様・借主様から代金を受け取り、不動産の引渡しを行います。引渡しに伴う諸手続きなどについてもお気軽にご相談ください。',
  },
];

const features = [
  {
    image: '/images/for-owner/iejmai.jpg',
    imageSp: '/images/for-owner/iejmai-sp.jpg',
    title: 'アイ企画の家じまい',
    body: '大切に使ってきた家、幼い頃育ったご実家、相続で受け継いだ祖先の古家。\nいつかは手放さないといけないのはわかっているけど、思い入れもあるし、、、\n新規活用や、次の方へ受け継ぐ前に、気持ちの整理整頓をしませんか。\n弊社では、思い出の詰まった建物を、フィルムカメラに残す撮影サービスを行なっています。\nフォトグラファーとともにご依頼先に伺い、撮影いたします。',
    activities: [
      {
        title: '「家じまい」撮影サービス',
        desc: '仲人のフォトグラファー宮﨑美咲さんとともにご依頼先に伺い、撮影いたします。右記リンクより仲人をご覧いただけます。',
        link: { label: '仲人 NAKA-BITO', href: NAKABITO_URL, external: true },
      },
    ],
  },
  {
    image: '/images/for-owner/chiiki.jpg',
    imageSp: '/images/for-owner/chiiki-sp.jpg',
    title: '地域づくりへの取り組み',
    body: '不動産は土地固有の条件だけでは“金額”が決まりません。その土地が属する地域も、査定価格に大きく関わります。そこでアイ企画では、そこに住む皆さんで、地域の魅力を高め、住みたいと思われる地域づくりをお手伝いする取り組みを行なっています。',
    activities: [
      {
        title: '空き家の管理',
        desc: '管理サービスとして、毎月1回の定期点検、簡易清掃などを行っています。\n\n毎月1回の定期点検 … 目視で家、及び周辺を確認します。また大雨、台風後などにも行います。\n簡易清掃 … 定期点検時、点検時間内で、草刈り、掃き掃除などを行います。\n報告書の提出 … 点検結果の報告書を、メールに添付し送付致します。\n看板設置 … 管理者を明示することで、近隣からのクレームの一時窓口、及び対応を行います。',
      },
      {
        title: '最新の売却価格の情報公開、共有',
        desc: 'お持ちの不動産周辺の最新の売却価格(坪単価)を把握し、相場観を知るお手伝いをしています。',
      },
      {
        title: '空き地の活用',
        desc: '駐車場をお探しの方の斡旋、草刈り業者紹介など',
      },
    ],
  },
];

const faqItems = [
  {
    q: '査定にはどのくらい時間がかかりますか？',
    a: '簡易査定は即日〜数日、現地調査を伴う詳細査定は1〜2週間程度です。',
  },
  {
    q: '売却にかかる費用はありますか？',
    a: '査定・提案、媒介契約には費用は発生しません。売却または賃貸が成約した際に、規定の仲介手数料を頂戴いたします。（成果報酬制）',
  },
  {
    q: '古い家でも売れますか？',
    a: 'はい、古い家にも魅力があります。リノベーション需要も高まっており、状態に合わせた最適な活用方法をご提案いたします。',
  },
  {
    q: '遠方に住んでいますが対応できますか？',
    a: 'はい、オンラインでのご相談や、現地の状況を写真・動画でお伝えするなど、遠方の方にも対応しております。',
  },
];

export default async function ForOwnerPage() {
  const [voices, stories] = await Promise.all([
    getLatestCustomerVoices()
      .catch(() => ({ contents: [], totalCount: 0, offset: 0, limit: 5 })),
    getStories({ limit: 3 })
      .catch(() => ({ contents: [], totalCount: 0, offset: 0, limit: 3 })),
  ]);

  return (
    <div className="bg-cream">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'ホーム', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: '不動産をお持ちの方へ' },
            ],
          }),
        }}
      />
      <Breadcrumb items={[{ label: 'アイ企画を知る' }, { label: '不動産をお持ちの方へ' }]} />

      {/* ヒーロー (Figma 4211:11400 PC: 1440×784 / 4211:11898 SP).
          PC: top 48px + content 640px + bottom 96px。画像 675×640 / 右 45px (Figma 4470:15598)。
          SP (4470:16054): top/bottom 60px、見出しと画像の間 32、画像 358×358 正方形 (SP 専用トリミング hero-sp.jpg) */}
      {/* スマホの横向きは、見出しを左・写真を右に並べ、写真を正方形のまま画面の高さに収める（デザインレビュー 2026-12-15）。
          折りたたみを開いた画面など、幅 768px 以上・高さ 500px 以上の横長の画面は PC のレイアウト（postcss/pc-breakpoint.cjs） */}
      <section className="pb-[3.75rem] tablet:pb-24 pt-[3.75rem] tablet:pt-12 sp-landscape:pt-6 sp-landscape:pb-10 max-w-[90rem] mx-auto">
        <div className="flex flex-col tablet:flex-row sp-landscape:flex-row items-stretch tablet:items-center sp-landscape:items-center gap-8 tablet:gap-[1.875rem]">
          <div className="flex-1 flex items-start tablet:items-center px-4 tablet:pl-[4.6875rem] tablet:pr-0">
            <h1 className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green text-left" style={{ fontFeatureSettings: "'palt' 1" }}>
              不動産を<br className="tablet:hidden" />お持ちの方へ
            </h1>
          </div>
          <div className="w-full px-4 tablet:px-0 tablet:w-[42.1875rem] tablet:mr-[2.8125rem] sp-landscape:w-auto sp-landscape:pl-0 shrink-0">
            <div className="relative aspect-square tablet:aspect-auto tablet:h-[40rem] sp-landscape:size-[max(12rem,calc(100svh_-_10rem))] rounded-3xl overflow-hidden">
              <Image
                src="/images/for-owner/hero-sp.jpg"
                alt="不動産をお持ちの方へ"
                fill
                className="object-cover tablet:hidden"
                priority
                sizes="100vw"
              />
              <Image
                src="/images/for-owner/hero.jpg"
                alt="不動産をお持ちの方へ"
                fill
                className="object-cover hidden tablet:block"
                priority
                sizes="(min-width: 1440px) 46.88vw, 675px"
              />
            </div>
          </div>
        </div>
      </section>

      {/* まずはご相談 (Figma PC 4470:15600 = 1440×720 / SP 4470:16058)。
          SP は背景写真のトリミングとグラデーションが PC と異なる (section-bg-sp.jpg) */}
      <Reveal as="section" className="relative overflow-hidden tablet:min-h-[45rem] tablet:flex tablet:items-center">
        <ParallaxLayer>
          <Image
            src="/images/for-owner/section-bg-sp.jpg"
            alt=""
            fill
            className="object-cover tablet:hidden"
            sizes="100vw"
          />
          <Image
            src="/images/for-owner/section-bg.jpg"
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
                不動産をお持ちですか？
              </p>
              <h2 className="font-mincho text-heading-32 tablet:text-heading-48 text-cream" style={{ fontFeatureSettings: "'palt' 1" }}>
                まずはご相談ください。
              </h2>
            </div>
            <div className="font-gothic font-medium text-body-m tablet:text-body-l text-cream">
              <p>本当は価値のある不動産、空き家や空き地などを眠らせていませんか？</p>
              <p>不動産は、ただ所有しているだけでは価値はどんどんと落ちてしまいます。</p>
              <p>それぞれ個性のある不動産だからこそ、小さな土地や古い建物にも、魅力があります。</p>
              <p>「アイ企画」では正しい情報を発信し、お客様自身が知識をつけられる図書館のような場を提供したいと考えています。</p>
              <p>そこで、医療業界で言うセカンドオピニオン的な立ち位置からのアドバイスをしています。</p>
              <p>お客様と共に考え、お客様の想いを共有し、その売却や活用方法などお客様の不動産の魅力を最大限に生かすご提案をいたします。</p>
            </div>
          </div>
        </div>
      </Reveal>

      {/* 売却までの流れ (SP 左寄せ)。PC 見出し・タイムライン・注記は幅 704 (Figma 4470:15606 / 15607 / 15613) */}
      <Reveal as="section" className="bg-cream py-[3.75rem] tablet:py-24">
        <div className="page-container">
          <div className="flex flex-col gap-2 items-start tablet:items-center tablet:text-center mb-10 tablet:mb-12">
            <p className="font-gothic font-medium text-body-s tablet:text-body-m text-dark-green">
              物件サポート
            </p>
            <h2 className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
              売却までの流れ
            </h2>
          </div>
          <CardArrowFlow steps={steps} maxWidthClassName="max-w-[44rem]" />
          {/* 注記: SP は py24 の枠 (4470:16075) → タイムラインから 24・下にも 24 / PC はタイムラインから 48 (section gap48) */}
          <div className="max-w-[44rem] mx-auto mt-6 pb-6 tablet:mt-12 tablet:pb-0">
            <p className="text-sm text-dark-green/50 leading-[1.6]">
              ※査定・提案、媒介契約には費用は発生しません。
            </p>
            <p className="text-sm text-dark-green/50 leading-[1.6]">
              ※売却または賃貸が成約した際に、規定の仲介手数料を頂戴いたします。(成果報酬制)
            </p>
          </div>
        </div>
      </Reveal>

      {/* アイ企画で物件を活用する (SP タイポ・余白を Round 24 と同パターンに) */}
      <Reveal as="section" className="bg-light-green paper-texture paper-texture-light py-[3.75rem] tablet:py-24">
        <div className="page-container">
          <div className="flex flex-col gap-2 mb-6 tablet:mb-8">
            <p className="font-gothic font-medium text-body-s tablet:text-body-m text-dark-green">
              アイ企画の強み
            </p>
            <h2 className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green" style={{ fontFeatureSettings: "'palt' 1" }}>
              アイ企画で<br className="tablet:hidden" />物件を活用する
            </h2>
          </div>
          {/* 導入文: 16px / 行間 2 (PC/SP 共通)。下余白 SP 34 (pb24 + gap10, 4470:16078) / PC 96 */}
          <div className="mb-[2.125rem] tablet:mb-24">
            <p className="font-gothic font-medium text-body-m text-dark-green">
              私たちのプロセスは、お客様のニーズに合わせたサポートを提供します。
            </p>
            <p className="font-gothic font-medium text-body-m text-dark-green">
              安心して次の一歩へ進めるよう、全力でお手伝いします。
            </p>
          </div>

          <div className="flex flex-col gap-[3.75rem] tablet:gap-24">
            {features.map((feature, i) => (
              <div
                key={feature.title}
                // 区切り線 rgba(42,54,59,.2)。SP (Paragraph-sp 4470:16085) は最後の活動カード（撮影サービス）の下に 64px あけて線
                // （Figma では余白が抜けていた。デザインレビュー IE5OJ4-zrcKO / IVZjock67aZw）、
                // PC (Paragraph 4470:15621) は pb96 の下に線
                className={`flex flex-col tablet:flex-row gap-8 tablet:gap-[3.625rem] items-start ${i < features.length - 1 ? 'pb-16 tablet:pb-24 border-b border-dark-green/20' : ''}`}
              >
                {/* Image (PC: テキストと 50:50, 616×461 r12 / SP: 763:508.67 r16, SP 専用トリミング) #9 */}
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
                          // SP: 本文が短い項目も高さ 143 で揃え、中身は上下中央 (Item 4732:20679 / 20684 h143 justify-center)
                          // PC: pt30 pb32 px30 (Item 4715:18744 / 18748)
                          className="bg-cream rounded-2xl p-6 min-h-[8.9375rem] flex flex-col justify-center tablet:block tablet:min-h-0 tablet:px-[1.875rem] tablet:pt-[1.875rem] tablet:pb-8"
                        >
                          <div className="flex flex-col gap-2">
                            <p className="font-gothic font-medium text-body-m tablet:text-category-2 text-dark-green">
                              {activity.title}
                            </p>
                            <p className="font-gothic font-medium text-body-s tablet:text-body-m text-black whitespace-pre-line">
                              {activity.desc}
                            </p>
                          </div>
                          {'link' in activity && activity.link && (
                            <div className="mt-4">
                              <Link
                                href={activity.link.href}
                                // Textlink: SP 12px Regular 行間1.8 (Textlink-sp) / PC 14px Medium (JP/Button S)
                                className="inline-flex items-center gap-1 text-[0.75rem] leading-[1.8] font-normal tablet:text-[0.875rem] tablet:leading-none tablet:font-medium font-gothic text-dark-green hover:opacity-70 transition-opacity"
                                {...(activity.link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                              >
                                {activity.link.label}
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-dark-green">
                                  <path d="M9 6L15 12L9 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </Link>
                            </div>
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

      {/* 物件のその後のはなし (Figma 4211:11931) - 共通 StorySection */}
      <Reveal>
        <StorySection stories={stories.contents} title="物件のその後のはなし" />
      </Reveal>

      {/* ブログへのバナー。Figma の「不動産活用に関する記事」(PC 4470:15592 内。記事カードの並び) の位置に置く。
          記事を本サイトに移すまでは、今のブログ（別サイト）へ案内する */}
      <Reveal>
        <LinkBanner
          href={BLOG_URL}
          label="アイ企画のブログ"
          title="不動産活用に関する記事"
          titleSp={<>不動産活用に<br />関する記事</>}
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
        <FaqSection items={faqItems.map((item) => ({ question: item.q, answer: item.a }))} />
      </Reveal>

      {/* CTA バナー (Figma 4211:11813/11873) - 共通 ContactCtaBanner */}
      <Reveal>
        <ContactCtaBanner
          bgImage="/images/for-owner/banner-contact.jpg"
          heading={<>不動産に関すること、<br />ぜひご相談ください。</>}
          // Figma PC 4470:15647 pb144 / SP 4470:16121 pt0 pb120 (FAQ 直後・フッター直前)
          sectionPaddingClassName="pt-0 pb-[7.5rem] tablet:pb-36"
          ctas={[
            { label: '不動産をお持ちの方', href: '/contact?category=sell' },
            { label: 'その他のお問い合わせ', href: '/contact' },
          ]}
        />
      </Reveal>
    </div>
  );
}

import { cache } from 'react';
import CmsImage from '@/components/common/CmsImage';
import TocNav from '@/components/ui/navigation/TocNav';
import PageNavSp from '@/components/ui/navigation/PageNavSp';
import ServiceCTA from '@/components/ui/card/ServiceCTA';
import Reveal from '@/components/common/Reveal';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/pageMetadata';
import Breadcrumb from '@/components/ui/navigation/Breadcrumb';
import { articleJsonLd, breadcrumbJsonLd } from '@/lib/jsonLd';
import { getStaffInterview } from '@/lib/microcms/queries';
import {
  isPortraitImage,
  staffInterviewFromCms,
  type StaffInterviewArticle,
  type StaffInterviewImage,
  type StaffInterviewQuote,
  type StaffInterviewSpeaker,
} from '@/lib/staffInterview';
import { imageSizes } from '@/lib/breakpoints';

// microCMS の入力を 1 時間以内に反映する（ストーリーと同じ間隔）
export const revalidate = 3600;

// 意味の切れ目で改行させるため、句ごとに分けて持つ（BreakPhrases で inline-block にする）
const ARTICLE_TITLE = ['街をつくるのは、', 'そこに暮らす人たち。'];
const ARTICLE_LEAD = ['三島で暮らし、三島で働く。', 'アイ企画が大切にしていること。'];

/**
 * 記事の中身は microCMS の「スタッフインタビュー」（API `staff-interview`）から読む。
 * このファイルの原稿は、microCMS にまだ入力が無い時と、入力が空の項目に出す「はじめの原稿」。
 *
 * 原稿は nakabito の取材メンバー（宮﨑 美咲さん）による読み物記事。
 * 以前の「司会／話し手」の対談形式から、ストーリー詳細（/stories/[id]）と同じ記事レイアウトに変更。
 * 段落内の改行は原稿どおり \n で持ち、white-space: pre-line で表示する。
 */
type ArticleSection = StaffInterviewArticle['sections'][number];

const articleSections: ArticleSection[] = [
  {
    paragraphs: [
      { speaker: 'both', text: '子どもの頃は、三島のことをつまらない街だと思っていました' },
      'そう話すのは、三島で不動産業を営むアイ企画のお二人。',
      '田舎すぎるわけでもなければ、都会でもない。東京で流行したものが遅れてやってくるような、どこか中途半端な街。学生時代は刺激を求め、遊びに行くのは隣の沼津市や東京だったという。',
      'そんな三島への印象が変わったのは、一度街を離れ、再び戻ってきてからのこと。',
      { speaker: 'tsunenari', text: '戻ってきたら、意外と面白い街だなと思ったんです。学生の頃には気づけなかった人たちの面白さに気づくようになって' },
      'かつて物足りなく感じていた街の姿は、時間を経て、暮らしやすさへと変わっていた。',
    ],
  },
  {
    heading: '街を面白くするのは、人だった。',
    paragraphs: [
      '学生時代に留学したポートランド。\nもともとは工場の街だった場所に、ヒッピーやアーティスト、さまざまな表現者が集まり、街の雰囲気が少しずつ変わっていった変化を目の当たりにした経験が、街を見る視点を変えたという。',
      { speaker: 'tsunenari', text: 'こうやって街って変わっていくんだな、と実感したんです' },
      '三島に戻ってきてからも、個人で店を営む人や、自分たちなりの表現を続ける人たちの存在に目が向くようになった。',
      '街の魅力は、大きな商業施設や目新しい観光資源だけで生まれるものではない。そこに暮らす人たちが、それぞれの生活のなかで小さな営みを重ねていくこと。その積み重ねが、街の表情をつくっていく。',
      { speaker: 'tsunenari', text: '結局、人なんだなと思いました' },
      '三島には、外から来た人や新しいものを、自然に受け入れる空気があるという。',
      '誰かが新しい店を始めれば、昔から街にいる人たちが受け入れ、若い世代の挑戦を面白がり、ときには世話を焼きながら見守る。',
      '新しいものを拒むのでも、ただ流行を追いかけるのでもない。\nそんな人と人との距離感が、この街には残っている。',
    ],
    image: { url: '/images/staff-interview/photo-body-1.jpg' },
  },
  {
    heading: '中途半端だからこその、豊かさ。',
    paragraphs: [
      'お二人が三島を語るとき、何度も出てきたのが「中途半端」という言葉だった。都会でもなく、田舎でもない。けれど、東京へ行こうと思えばすぐに行ける。少し車を走らせれば、海や山など豊かな自然がある。\n大きなスーパーもあれば、昔から続く八百屋や肉屋、魚屋もある。',
      { speaker: 'daichi', text: '若い頃は刺激を求めて外に出たんですけど、今は昔から続いているもののほうに、豊かさを感じるようになりました' },
      'この土地は、休日には海へ出かけたり、釣りをしたり、特別な施設へ行かなくても、自然のなかで過ごすこともできる。\n一方で、日々の買い物に困ることもない。\nそうした暮らしのバランスが心地よい街。',
      { speaker: 'tsunenari', text: '三島が東京になろうとする必要はないと思うんです。刺激が欲しければ東京にはすぐに行けるんだから' },
      '街が必要以上に盛り上がらなくてもいい。\n新しいものが次々と生まれることだけが、街の豊かさではない。\nむしろ、昔から続いてきた普通の営みが、これからも当たり前に続いていくこと。そんな素朴な暮らしにこそ、価値を感じるようになったという。',
    ],
  },
  {
    heading: '家を売るのではなく、暮らしの選択肢を増やしたい。',
    paragraphs: [
      'お二人がお父様から仕事を引き継いで、およそ4年。\n二人で事業を担うようになってから、アイ企画の働き方も少しずつ変化してきた。',
      '以前はチラシを中心に情報を届けていたが、今ではSNSを使った発信やオンラインでの打ち合わせも増えた。それに伴い、若い世代や首都圏からの移住者との出会いも増えている。',
      '三島への移住を考える人たちが求めているのは、必ずしも不便を楽しむような田舎暮らしではない。自然の近くで暮らしたい。でも、これまで当たり前だった生活の便利さも失いたくない。そんな人たちにとって、三島はちょうどよい場所なのかもしれない。',
      { speaker: 'daichi', text: '三島は田舎だから不動産が安い、という場所ではないんです。がっつり田舎暮らしをしたい人には、少し物足りないかもしれない。でも、そのバランスがいいんですよね' },
      'アイ企画が大切にしているのは、そうした一人ひとりの暮らしに合った選択肢を提案すること。家を建てるとなれば、まずハウスメーカーを思い浮かべる人も多い。けれど、設計事務所に依頼する方法もあれば、中古住宅を購入して手を入れる方法もある。',
      { speaker: 'daichi', text: 'ハウスメーカーが悪いということではなくて、それ以外にも選択肢があることを知ってほしいんです' },
      '住まいの選び方が変われば、暮らしのあり方も変わる。だからこそ、すぐに何かを売るのではなく、まずはその人がどんな暮らしをしたいのかを考える。時には、今はまだ買わなくてもいいのではないかと伝えることもあるそう。',
      { speaker: 'daichi', text: '基本的には、お客さんファーストです。それが巡り巡って次の出会い、仕事にもつながっていくと思っているので' },
      '目先の利益よりも、その先にある生活を考える。\nそれが、アイ企画の仕事の根底にあるように感じた。',
    ],
    image: { url: '/images/staff-interview/photo-body-2.jpg' },
  },
  {
    heading: '残せるものは残し、使えるものは使う。',
    paragraphs: [
      'お二人とも古い建物が好きだという。',
      '不動産の仕事では、古い家を取り壊して土地として売ったほうが、取引を進めやすい場合もある。それでも、まだ使えるものを簡単に壊してしまうことには、違和感があると話す。',
      { speaker: 'daichi', text: '残せるものは残したいし、使えるものは使いたいんです' },
      'この地域には、腕のよい職人や工務店がいる。\n古い建物を生かすための知恵や技術もある。\nそうした人たちとのつながりを生かしながら、一つひとつの建物に向き合っていく。',
      '建物を残すこと自体が目的なのではない。\nそこに暮らす人にとって、本当に心地よい選択は何なのか。\nその答えを一緒に考えることを大切にしているように感じた。',
      { speaker: 'both', text: '自分たちも、この街に住んでいるということが大きいのかもしれません' },
      '家を売ったあとも、街のどこかで顔を合わせるかもしれない。同じ地域で暮らしているからこそ、売ったら終わりという関係ではなく、長く安心して暮らせる住まいを届けたいという想いが強くある。',
    ],
  },
  {
    heading: 'この街に、ずっといるという仕事。',
    paragraphs: [
      'そうした想いから、アイ企画と地域のつながりは、不動産の仕事だけにとどまらない。',
      '事務所の前で餅つきを開けば、近所の人や昔からのお客さんが顔を出す。畑で育てたみかんなど、季節の作物をお客さんに届けることもある。町の祭りや地域の行事にも参加する。子どもが地域のしゃぎりに参加していることも、近所の人たちとのつながりをつくっている。\n特別大きなことをしなくても、日々の暮らしのなかで自然と関係が生まれていく。',
      { speaker: 'daichi', text: 'ここにずっといることも、仕事なのかもしれません' },
      '住まいを紹介することは、その街での暮らしを紹介することでもある。\nだからこそ、街のことを知り、そこで暮らす人たちと関わり続ける。\n長く地域に根づいてきた不動産会社だからこそ、築ける関係があると思う。',
    ],
  },
  {
    heading: '変わっていく街と、変わらずにいてほしいもの。',
    paragraphs: [
      '今、三島の周辺でも新しい動きが生まれている。\n沼津、裾野、御殿場、伊豆…\nそれぞれの街に、それぞれの面白さがある。',
      '何か新しいものに触れたくなったら、少し足を延ばせばいい。\nそしてまた、いつもの暮らしへ戻ってくることができる。',
      { speaker: 'tsunenari', text: '三島は、ゆるいんですよね' },
      '街を変えてやろうという強い気負いよりも、自分が心地よく暮らせる場所を選び、好きなことを始める。そんな人たちが集まっているように感じるという。',
      '10年後、三島がどんな街になっているのかは分からない。\nけれど、大きな開発や一時的な流行だけが、街の未来を決めるわけではない。',
      '昔から続く商店があり、新しく店を始める若い人がいて、そこへ足を運ぶ地域の人たちがいる。そんな何気ない営みの積み重ねが、これからの街をつくっていく。',
      '家を売ることも、街で暮らすことも、その先にある日常を大切にするという意味では同じなのかもしれない。',
      'アイ企画は今日も、三島という街のなかで、人と人をつなぎながら仕事を続けている。',
    ],
  },
];

const writer = {
  /** 記事冒頭の「文：」に出す名前 */
  byline: '宮﨑 美咲｜nemurineco',
  /** 記事末尾の「この記事を書いた人」 */
  name: '宮﨑美咲　Misaki Miyazaki',
  description:
    '1994年生まれ、群馬県出身。介護職、スタジオ勤務を経て、2018年よりフリーランスの写真家として活動。企業や作家、家族などの撮影を手がけるほか、インドを中心に作品制作を行う。',
};

const speakers: Record<Exclude<StaffInterviewSpeaker, 'both'>, { name: string; avatar: string }> = {
  daichi: { name: '大地', avatar: '/images/staff-interview/avatar-daichi.jpg' },
  tsunenari: { name: '恒成', avatar: '/images/staff-interview/avatar-tsunenari.jpg' },
};

function QuoteBubble({ quote }: { quote: StaffInterviewQuote }) {
  const people = quote.speaker === 'both' ? [speakers.daichi, speakers.tsunenari] : [speakers[quote.speaker]];
  return (
    <div className="rich-comment">
      {/* 吹き出しの1行目の高さにアイコンの中心をそろえる（吹き出しの上 padding SP 24 / PC 30 に合わせる） */}
      <div className="rich-comment-avatar pt-3.5 tablet:pt-5">
        <div className="flex">
          {people.map((person, i) => (
            <div
              key={person.name}
              className={`relative w-11 h-11 tablet:w-[3.125rem] tablet:h-[3.125rem] rounded-full overflow-hidden ${
                i > 0 ? '-ml-4 ring-2 ring-cream' : ''
              }`}
            >
              <CmsImage image={{ url: person.avatar }} alt="" fill className="object-cover" sizes="50px" />
            </div>
          ))}
        </div>
        <span className="rich-comment-avatar-name">{people.map((person) => person.name).join('・')}</span>
      </div>
      <div className="rich-comment-bubble">
        <p>{quote.text}</p>
      </div>
    </div>
  );
}

const staffProfiles = [
  {
    name: '髙野大地',
    avatar: '/images/staff-interview/avatar-daichi.jpg',
    description:
      '髙野家の第三子で長男。二児の父。息子たちと参加する三島の伝統「しゃぎり」で、地域が大家族のように子どもを育てるあたたかさを知る。前職は大工で、黙々と何かを作ることが好き。',
  },
  {
    name: '髙野恒成',
    avatar: '/images/staff-interview/avatar-tsunenari.jpg',
    description:
      '髙野家の第四子で次男。アメリカ・ポートランドへの留学で「街を作っているのは人だ」と気づき、後に三島の人の魅力に惹かれて帰郷。休日は海や山で過ごすことが好き。',
  },
];

const defaultArticle: StaffInterviewArticle = {
  title: ARTICLE_TITLE,
  lead: ARTICLE_LEAD,
  heroImage: '/images/staff-interview/hero.jpg',
  byline: writer.byline,
  sections: articleSections,
  writer: { name: writer.name, description: writer.description },
  staffProfiles,
};

// メタ情報とページ本体の 2 か所で使うので、1 回の表示で 1 度だけ取りに行く
const getArticle = cache(
  async (): Promise<StaffInterviewArticle> => staffInterviewFromCms(await getStaffInterview(), defaultArticle),
);

export async function generateMetadata(): Promise<Metadata> {
  const article = await getArticle();
  return pageMetadata({
    title: 'スタッフインタビュー',
    description: `${article.lead.join('')}三島で不動産業を営むアイ企画の二人を、nakabito の取材メンバーが紹介します。`,
    path: '/staff-interview',
  });
}

/**
 * 本文の写真。横長・正方形・寸法が分からない写真は今までどおり 763:509 に切り抜く。
 * 縦長（microCMS の height > width）は、物件・暮らしを知るの本文と同じく、
 * スマホは横幅いっぱい、PC は本文の左端にそろえて横長の写真と同じ高さ、元の縦横比のまま出す。
 */
function InterviewBodyPhoto({ image }: { image: StaffInterviewImage }) {
  if (isPortraitImage(image)) {
    return (
      // 枠の大きさは globals.css の .rich-portrait-frame（SP は横幅いっぱい、PC は左寄せで横長の写真と同じ高さ）
      <div
        className="rich-portrait-frame img-skeleton relative overflow-hidden rounded-2xl tablet:rounded-3xl mb-8 tablet:mb-12"
        style={{ aspectRatio: `${image.width} / ${image.height}` }}
      >
        {/* rich-portrait を付けて、.rich-content img の 763:509 切り抜きをこの img には当てない */}
        <CmsImage
          image={image}
          alt=""
          fill
          className="object-cover rich-portrait"
          // PC の幅は高さ（横長の写真と同じ）× 縦横比。本文の幅（51.0vw / 734px）の 6 割を超えない
          sizes={imageSizes({ wide: '30.6vw', pc: '440px', sp: '100vw' })}
          quality={90}
        />
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[763/509] rounded-2xl tablet:rounded-3xl overflow-hidden mb-8 tablet:mb-12 img-skeleton">
      <CmsImage
        image={image}
        alt=""
        fill
        className="object-cover"
        sizes={imageSizes({ wide: '51.0vw', pc: '734px', sp: '100vw' })}
        quality={90}
      />
    </div>
  );
}

/** 句の途中で改行されないよう、句ごとに inline-block で並べる（幅が足りない句だけ中で折り返す） */
function BreakPhrases({ phrases }: { phrases: string[] }) {
  return (
    <>
      {phrases.map((phrase) => (
        <span key={phrase} className="inline-block">
          {phrase}
        </span>
      ))}
    </>
  );
}

export default async function StaffInterviewPage() {
  const article = await getArticle();
  const tocItems = article.sections.flatMap((s) => (s.heading ? [s.heading] : []));
  let tocIndex = 0;

  return (
    <div className="bg-cream">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            breadcrumbJsonLd([{ name: 'ホーム', path: '/' }, { name: 'アイ企画を知る' }, { name: 'スタッフインタビュー', path: '/staff-interview' }]),
            // 記事としての情報（見出し・写真・書いた人・発行者）。日付は microCMS に入力がある時だけ出る
            articleJsonLd({
              headline: article.title.join(''),
              description: article.lead.join(''),
              path: '/staff-interview',
              image: article.heroImage,
              datePublished: article.publishedAt,
              dateModified: article.updatedAt,
              authorName: article.writer.name.split(/[\s　]/)[0] || undefined,
            }),
          ]),
        }}
      />
      <Breadcrumb items={[{ label: 'アイ企画を知る' }, { label: 'スタッフインタビュー' }]} />

      {/* ヒーロー: ストーリー詳細 (/stories/[id]) と同じ「左に写真・右にタグ＋タイトル＋書き手」の構成
          (Figma 4470:14621 PC: pt-48 pb-96 px-45 / 4470:16255 SP: py-60 px-16, gap-32) */}
      <section className="pt-12 pb-24 px-[2.8125rem] max-w-[90rem] mx-auto max-tablet:px-4 max-tablet:py-[3.75rem]">
        <div className="flex max-tablet:flex-col gap-0 max-tablet:gap-8">
          {/* 写真は二人が横に並んだ横長のため、ストーリーの正方形に近い枠だと端の人が切れる。元写真と同じ 3:2 で見せる */}
          <div className="max-tablet:order-2 tablet:w-[42.1875rem] shrink-0 aspect-[3/2] rounded-3xl overflow-hidden relative img-skeleton">
            <CmsImage
              image={{ url: article.heroImage }}
              alt={article.staffProfiles.map((staff) => staff.name).join('と')}
              fill
              className="object-cover"
              sizes={imageSizes({ wide: '46.88vw', pc: '675px', sp: '100vw' })}
              // 既定の画質 75 だと顔や髪にブロック状の崩れが出るため上げる（元画像は Figma の 4096px 原本から書き出し）
              quality={90}
              priority
            />
          </div>

          <div className="flex-1 flex flex-col gap-12 items-start justify-center tablet:pl-[5.5625rem] tablet:pr-[3.75rem] max-tablet:contents">
            <div className="max-tablet:order-1 flex flex-col gap-4 tablet:gap-8 items-start tablet:items-center w-full">
              <span className="tag">スタッフインタビュー</span>
              <h1
                className="font-mincho text-heading-32 tablet:text-heading-48 text-dark-green text-left tablet:text-center"
                style={{ fontFeatureSettings: "'palt' 1" }}
              >
                <BreakPhrases phrases={article.title} />
              </h1>
            </div>

            <p className="max-tablet:order-3 w-full text-body-m tablet:text-body-l font-gothic font-medium text-dark-green text-center">
              文：{article.byline}
            </p>
          </div>
        </div>
      </section>

      {/* SP: フローティング TOC ボタン */}
      <PageNavSp items={tocItems} />

      {/* 本文: 目次サイドバー + 記事 (Figma 4470:14633 PC: pb-96 / 4470:16266 SP: pb-120) */}
      <Reveal
        as="section"
        className="pb-24 px-[2.8125rem] tablet:pr-[4.6875rem] max-w-[90rem] mx-auto max-tablet:px-4 max-tablet:pb-[7.5rem]"
      >
        <div className="flex max-tablet:flex-col items-start tablet:justify-between">
          <div className="hidden tablet:block tablet:w-[20.1875rem] shrink-0 tablet:sticky tablet:top-[calc(96*var(--fx))]">
            <div className="bg-light-green rounded-[2rem] px-[1.875rem] py-[2.8125rem]">
              <TocNav items={tocItems} />
            </div>
          </div>

          <article className="w-full tablet:w-[45.875rem]" data-mobile-toc-start>
            {/* 見出し・本文・写真の文字組みと余白は microCMS のストーリー本文と同じ .rich-content を使う */}
            <div className="rich-content tablet:pt-6">
              {/* SP 24px だと2句目が1文字だけ次の行に落ちるため、リードだけ SP 22px にする */}
              <h2 className="max-tablet:!text-[1.375rem]">
                <BreakPhrases phrases={article.lead} />
              </h2>
              {article.sections.map((section, sIdx) => (
                <div key={sIdx}>
                  {section.heading && (
                    <h2 id={`toc-${tocIndex++}`} className="pt-7 tablet:pt-12">
                      {section.heading}
                    </h2>
                  )}
                  {section.paragraphs.map((paragraph, pIdx) =>
                    typeof paragraph === 'string' ? (
                      <p key={pIdx} className="whitespace-pre-line">
                        {paragraph}
                      </p>
                    ) : (
                      <QuoteBubble key={pIdx} quote={paragraph} />
                    ),
                  )}
                  {section.image && <InterviewBodyPhoto image={section.image} />}
                </div>
              ))}
            </div>

            {/* 書き手とスタッフのプロフィール (data-mobile-toc-end: ここまで TOC ボタン表示)。
                カードの寸法は以前のスタッフプロフィール (PC 4470:15497 / SP 4470:15818) を踏襲 */}
            <div
              className="bg-light-green rounded-2xl px-6 py-8 tablet:px-[3.75rem] tablet:py-12 flex flex-col gap-8 tablet:gap-10"
              data-mobile-toc-end
            >
              <div>
                <p className="font-gothic font-medium text-body-s text-dark-green mb-2">この記事を書いた人</p>
                <p
                  className="font-mincho text-heading-16 tablet:text-heading-18 text-dark-green mb-1 tablet:mb-2"
                  style={{ fontFeatureSettings: "'palt' 1" }}
                >
                  {article.writer.name}
                </p>
                <p className="font-gothic text-body-s text-dark-green">{article.writer.description}</p>
              </div>

              <div className="border-t border-dark-green/10 pt-8 tablet:pt-10">
                <p className="font-gothic font-medium text-body-s text-dark-green mb-4">アイ企画のふたり</p>
                <div className="grid grid-cols-1 tablet:grid-cols-2 gap-6 tablet:gap-[1.875rem]">
                  {article.staffProfiles.map((staff) => (
                    <div key={staff.name}>
                      <div className="flex items-center gap-3 tablet:gap-4 h-[3.1875rem] mb-1 tablet:mb-2">
                        {staff.avatar && (
                          <div className="w-11 h-11 tablet:w-[3.1875rem] tablet:h-[3.1875rem] rounded-full overflow-hidden relative shrink-0">
                            <CmsImage image={{ url: staff.avatar }} alt={staff.name} fill className="object-cover" sizes="51px" />
                          </div>
                        )}
                        <h3
                          className="font-mincho text-heading-16 tablet:text-heading-18 text-dark-green"
                          style={{ fontFeatureSettings: "'palt' 1" }}
                        >
                          {staff.name}
                        </h3>
                      </div>
                      <p className="font-gothic text-body-s text-dark-green">{staff.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>
      </Reveal>

      {/* サービス CTA (共通コンポーネント Figma 4211:11395) */}
      <Reveal>
        <ServiceCTA />
      </Reveal>
    </div>
  );
}

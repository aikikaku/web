import { COMPANY, PARKING_URL, SITE_URL } from '@/lib/site';

/**
 * /llms.txt。AI の検索・回答サービスに、このサイトが何のサイトで、どのページに何があるかを伝えるテキスト
 * （llmstxt.org の書き方: 見出し・要約・ページへのリンクを Markdown で並べる）。
 * 会社の情報は会社概要（/about）と同じ内容だけを書く。ページを足した時は、ここにも足す
 */
export const dynamic = 'force-static';

const page = (path: string, title: string, note: string) => `- [${title}](${SITE_URL}${path}): ${note}`;

const body = `# アイ企画（${COMPANY.name}）

> ${COMPANY.region}${COMPANY.locality}の不動産会社です。${COMPANY.business}を行っています。このサイトでは、売買・賃貸の物件と、三島の暮らしにまつわる読みものを掲載しています。

- 所在地: ${COMPANY.region}${COMPANY.locality}${COMPANY.street}
- 電話: ${COMPANY.tel}（月曜日〜土曜日 9:00〜19:00。日曜日・祝日は休み）
- 免許: ${COMPANY.license}

## 物件

${page('/properties', '物件を探す', '三島市を中心とした売買・賃貸の物件一覧。地域や種別で絞り込めます。各物件のページに、価格・所在地・間取り・写真があります')}

## 相談する

${page('/for-customer', '不動産をお探しの方へ', '購入・賃貸を考えている方への案内と、相談から引き渡しまでの流れ')}
${page('/for-owner', '不動産をお持ちの方へ', '売却・賃貸を考えている方への案内と、相談から引き渡しまでの流れ')}
${page('/contact', 'お問い合わせ', '購入・売却・賃貸の相談と、物件への問い合わせのフォーム')}

## アイ企画について

${page('/about', 'アイ企画について', '企業理念・ビジョン・会社概要')}
${page('/message', 'ご挨拶', '代表からのご挨拶')}
${page('/staff-interview', 'スタッフインタビュー', '三島で不動産業を営むアイ企画の二人の紹介')}
${page('/voice', 'お客様の声', 'アイ企画を利用したお客様からの声')}

## 読みもの

${page('/stories', '暮らしを知る', '三島の暮らしにまつわるストーリー')}

## Optional

- [駐車場マップ](${PARKING_URL}): 三島市の月極駐車場の空き状況と申し込み（別サイト）
${page('/privacy-policy', 'プライバシーポリシー', '個人情報の取り扱い')}
${page('/sitemap.xml', 'サイトマップ', '全ページの URL（物件・ストーリーの各ページを含む）')}
`;

export function GET() {
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

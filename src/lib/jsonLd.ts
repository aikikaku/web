import { COMPANY, SITE_URL } from '@/lib/site';
import { SITE_NAME } from '@/lib/pageMetadata';

/**
 * 検索エンジンと AI 向けの構造化データ（JSON-LD）。ページの <script type="application/ld+json"> に入れる。
 * 会社の情報（RealEstateAgent）はレイアウトで全ページに出している
 */

/**
 * 構造化データを <script type="application/ld+json"> に入れる文字列にする。
 * JSON.stringify だけだと、値に「</script>」が入ったとき（物件名・記事タイトルなど microCMS の入力）に
 * そこで script が閉じ、続きが HTML として解釈される。「<」を \u003c に置き換えて防ぐ（JSON としての意味は同じ）
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const ORGANIZATION = { '@type': 'Organization', name: COMPANY.name, url: SITE_URL, logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.svg` } };

const absolute = (pathOrUrl: string) => (pathOrUrl.startsWith('http') ? pathOrUrl : `${SITE_URL}${pathOrUrl === '/' ? '' : pathOrUrl}`);

/**
 * パンくず。path の無い項目（「アイ企画を知る」のように、ページの無い分類）は載せない。
 * 構造化データでは、最後の項目以外に URL が要るため（画面のパンくずには今までどおり出す）
 */
export function breadcrumbJsonLd(items: { name: string; path?: string }[]) {
  const withUrl = items.filter((item) => item.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: withUrl.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: absolute(item.path!) })),
  };
}

/** トップページ: サイトそのもの */
export function websiteJsonLd() {
  return { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, alternateName: COMPANY.name, url: SITE_URL, inLanguage: 'ja', publisher: ORGANIZATION };
}

interface ArticleInput {
  headline: string;
  description: string;
  path: string;
  /** 記事の写真の URL（絶対 URL か、サイト内のパス） */
  image?: string;
  datePublished?: string;
  dateModified?: string;
  /** 書いた人の名前。省略時はアイ企画（会社）を書き手にする */
  authorName?: string;
}

/** 記事（ストーリー・スタッフインタビュー）。発行者はアイ企画 */
export function articleJsonLd({ headline, description, path, image, datePublished, dateModified, authorName }: ArticleInput) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description,
    mainEntityOfPage: absolute(path),
    url: absolute(path),
    inLanguage: 'ja',
    ...(image && { image: absolute(image) }),
    ...(datePublished && { datePublished }),
    ...((dateModified ?? datePublished) && { dateModified: dateModified ?? datePublished }),
    author: authorName ? { '@type': 'Person', name: authorName } : ORGANIZATION,
    publisher: ORGANIZATION,
  };
}

/** よくある質問（画面に出している質問と答えをそのまま渡す） */
export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })),
  };
}

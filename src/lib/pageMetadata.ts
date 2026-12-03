import type { Metadata } from 'next';
import type { MicroCMSImage } from '@/types/microcms';
import { getImageUrl, hasNoImage } from '@/lib/microcms/image';

export const SITE_NAME = 'アイ企画';
/** トップページの title・description（レイアウトの既定値と同じ） */
export const SITE_TITLE = 'アイ企画 | 静岡県三島市の不動産情報';
export const SITE_DESCRIPTION =
  '静岡県三島市を中心に、不動産の売買・賃貸情報をお届けします。物件探しから暮らしの情報まで、アイ企画にお任せください。';

/** サイト共通の OG 画像（src/app/opengraph-image.tsx が作る 1200×630）。ページに専用の写真が無い時に使う */
const DEFAULT_OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: SITE_TITLE };

interface PageMetadataInput {
  /** ページのタイトル。「| アイ企画」は付けずに渡す（<title> と og:title で付ける） */
  title: string;
  description: string;
  /** ページのパス（例: '/about'）。og:url に出す */
  path: string;
  /** SNS で共有した時に出す写真（物件のメイン画像・ストーリーのサムネイル）。無い時はサイト共通の画像 */
  image?: MicroCMSImage | null;
  /**
   * 正規の URL（canonical）として path を出すか。既定は出す（?draftKey= などが付いた URL でも、同じページとして扱われる）。
   * ページ送り（?page=2）のある一覧は false にする。2 ページ目以降が 1 ページ目と同じページ扱いになるのを避ける
   */
  canonical?: boolean;
}

/**
 * SNS で共有した時の写真（1200×630 に切り抜いた JPEG）。写真が無い時（未設定・「画像なし」用の画像）は undefined。
 * WebP は対応していない共有先があるため、JPEG で出す
 */
export function ogImage(image: MicroCMSImage | undefined | null): { url: string; width: number; height: number } | undefined {
  if (hasNoImage(image)) return undefined;
  return { url: getImageUrl(image, { width: 1200, height: 630, format: 'jpg' }), width: 1200, height: 630 };
}

/**
 * ページの metadata。title・description に加えて、SNS で共有した時の表示（og:title・og:description・og:url・og:image と
 * X のカード）をページごとに出す。
 *
 * Next.js の openGraph・twitter は、レイアウトの指定に足されず丸ごと置き換わる。ページで title と description だけを
 * 指定すると、og:title・og:description はレイアウトの「サイト全体の文言」のままになり、どのページを共有しても同じ表示になる。
 * 置き換わる時にはレイアウトの og:image（opengraph-image.tsx）も外れるので、画像もここで指定する
 */
export function pageMetadata({ title, description, path, image, canonical = true }: PageMetadataInput): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;
  const images = [ogImage(image) ?? DEFAULT_OG_IMAGE];
  return {
    title,
    description,
    ...(canonical && { alternates: { canonical: path } }),
    openGraph: { type: 'website', locale: 'ja_JP', siteName: SITE_NAME, title: fullTitle, description, url: path, images },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images },
  };
}

/**
 * トップページの metadata。title と description はレイアウトの既定値を使い、正規の URL（canonical）と og:url だけを足す。
 * レイアウトに書くと、metadata を持たないページ（404 など）にもトップの URL が受け継がれてしまうので、トップで指定する
 */
export const homeMetadata: Metadata = {
  alternates: { canonical: '/' },
  openGraph: { type: 'website', locale: 'ja_JP', siteName: SITE_NAME, title: SITE_TITLE, description: SITE_DESCRIPTION, url: '/', images: [DEFAULT_OG_IMAGE] },
  twitter: { card: 'summary_large_image', title: SITE_TITLE, description: SITE_DESCRIPTION, images: [DEFAULT_OG_IMAGE] },
};

/** HTML（microCMS のリッチエディタ）から文字だけを取り出す。空白はまとめる */
export function plainText(html: string | undefined | null): string {
  return (html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 検索結果や AI の要約に出る説明文（description）を、決まった書き出し + 本文の冒頭で作る。
 * 全体で max 文字に収め、切った時は「…」で終える。本文が無ければ書き出しだけを返す
 */
export function describeWithExcerpt(lead: string, body: string | undefined | null, max = 120): string {
  const text = plainText(body);
  if (!text) return lead;
  const room = max - lead.length;
  if (room < 20) return lead;
  return lead + (text.length <= room ? text : `${text.slice(0, room - 1)}…`);
}

import type { News } from '@/types/microcms';
import { SITE_URL } from '@/lib/site';

/** トップのお知らせ欄に出す件数（Figma 4470:14109 / 4470:14832 は 3 件） */
export const NEWS_LIMIT = 3;

/** リンクの文言が空の時に出す文言 */
const DEFAULT_LINK_LABEL = '詳しく見る';

/** お知らせ欄の 1 件（NewsAccordion に渡す形。microCMS の項目のうち、画面に出すものだけ） */
export interface NewsItem {
  id: string;
  title: string;
  /** 公開日（日本時間。2025.08.01 の形） */
  date: string;
  /** 本文（改行をそのまま出す） */
  body: string;
  link?: { label: string; href: string; external: boolean };
}

/** 公開日時を「2025.08.01」の形にする（日本時間） */
export function formatNewsDate(iso: string): string {
  const parts = new Intl.DateTimeFormat('ja-JP', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(
    new Date(iso),
  );
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}.${part('month')}.${part('day')}`;
}

/**
 * リンク先を確かめる。サイト内のパス（/ から始まる）と http(s) の URL だけを通し、javascript: などは捨てる。
 * このサイトの URL（https://www.aikikaku.net/...）は、サイト内のパスにする（新しいタブで開かない）
 */
export function newsLinkTarget(url: string | undefined): { href: string; external: boolean } | undefined {
  const value = url?.trim();
  if (!value) return;
  if (value.startsWith('/') && !value.startsWith('//')) return { href: value, external: false };
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return;
  const site = new URL(SITE_URL);
  const sameSite = parsed.hostname === site.hostname || parsed.hostname === site.hostname.replace(/^www\./, '');
  if (sameSite) return { href: `${parsed.pathname}${parsed.search}${parsed.hash}`, external: false };
  return { href: parsed.href, external: true };
}

/** microCMS のお知らせを、お知らせ欄の 1 件にする */
export function toNewsItem(news: News): NewsItem {
  const target = newsLinkTarget(news.linkUrl);
  return {
    id: news.id,
    title: news.title.trim(),
    date: formatNewsDate(news.publishedAt),
    body: news.body?.trim() ?? '',
    link: target ? { label: news.linkLabel?.trim() || DEFAULT_LINK_LABEL, ...target } : undefined,
  };
}

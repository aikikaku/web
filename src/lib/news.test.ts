import { describe, expect, it } from 'vitest';
import { formatNewsDate, newsLinkTarget, toNewsItem } from './news';
import type { News } from '@/types/microcms';

const base: News = {
  id: 'n1',
  title: ' 夏季休業のお知らせ ',
  createdAt: '2025-07-31T15:00:00.000Z',
  updatedAt: '2025-07-31T15:00:00.000Z',
  publishedAt: '2025-07-31T15:00:00.000Z',
  revisedAt: '2025-07-31T15:00:00.000Z',
};

describe('formatNewsDate（公開日を日本時間の 2025.08.01 の形にする）', () => {
  it('UTC では前の日でも、日本時間の日付にする', () => {
    expect(formatNewsDate('2025-07-31T15:00:00.000Z')).toBe('2025.08.01');
    expect(formatNewsDate('2025-07-31T14:59:59.000Z')).toBe('2025.07.31');
  });

  it('月と日は 2 桁', () => {
    expect(formatNewsDate('2025-03-01T00:00:00.000Z')).toBe('2025.03.01');
  });
});

describe('newsLinkTarget（リンク先を確かめる）', () => {
  it('サイト内のパスはそのまま、新しいタブで開かない', () => {
    expect(newsLinkTarget('/contact')).toEqual({ href: '/contact', external: false });
  });

  it('このサイトの URL はサイト内のパスにする', () => {
    expect(newsLinkTarget('https://www.aikikaku.net/properties/abc?x=1#y')).toEqual({ href: '/properties/abc?x=1#y', external: false });
    expect(newsLinkTarget('https://aikikaku.net/stories')).toEqual({ href: '/stories', external: false });
  });

  it('ほかのサイトの http(s) の URL は、新しいタブで開く', () => {
    expect(newsLinkTarget(' https://nakabito.org/about ')).toEqual({ href: 'https://nakabito.org/about', external: true });
  });

  it('javascript: や data:、// から始まるもの、URL でない文字は捨てる', () => {
    for (const url of ['javascript:alert(1)', 'JavaScript:alert(1)', 'data:text/html,x', '//evil.example', 'お問い合わせ', '', '  ', undefined]) {
      expect(newsLinkTarget(url)).toBeUndefined();
    }
  });
});

describe('toNewsItem（microCMS のお知らせをお知らせ欄の 1 件にする）', () => {
  it('タイトルと本文の前後の空白を除き、日付を整える', () => {
    expect(toNewsItem({ ...base, body: '\n本文\n2 行目\n' })).toEqual({ id: 'n1', title: '夏季休業のお知らせ', date: '2025.08.01', body: '本文\n2 行目', link: undefined });
  });

  it('リンクの文言が空なら「詳しく見る」にする', () => {
    expect(toNewsItem({ ...base, linkUrl: '/contact' }).link).toEqual({ label: '詳しく見る', href: '/contact', external: false });
    expect(toNewsItem({ ...base, linkUrl: '/contact', linkLabel: 'お問い合わせ' }).link?.label).toBe('お問い合わせ');
  });

  it('リンク先が使えない時は、文言があってもリンクを出さない', () => {
    expect(toNewsItem({ ...base, linkUrl: 'javascript:alert(1)', linkLabel: '押す' }).link).toBeUndefined();
  });
});

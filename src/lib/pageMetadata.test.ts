import { describe, expect, it } from 'vitest';
import { describeWithExcerpt, homeMetadata, ogImage, pageMetadata, plainText } from './pageMetadata';

const photo = { url: 'https://images.microcms-assets.io/assets/a/b/main.jpg', width: 2400, height: 1600 };

describe('pageMetadata', () => {
  it('ページごとのタイトル・説明・URL を、SNS で共有した時の表示にも出す', () => {
    const meta = pageMetadata({ title: 'アイ企画について', description: '会社概要をご紹介します。', path: '/about' });
    expect(meta.title).toBe('アイ企画について');
    expect(meta.description).toBe('会社概要をご紹介します。');
    expect(meta.openGraph).toMatchObject({
      type: 'website',
      locale: 'ja_JP',
      siteName: 'アイ企画',
      title: 'アイ企画について | アイ企画',
      description: '会社概要をご紹介します。',
      url: '/about',
    });
    expect(meta.twitter).toMatchObject({ card: 'summary_large_image', title: 'アイ企画について | アイ企画', description: '会社概要をご紹介します。' });
  });

  it('写真を渡さないページは、サイト共通の OG 画像を出す', () => {
    const meta = pageMetadata({ title: 'お客様の声', description: '説明', path: '/voice' });
    const expected = [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'アイ企画 | 静岡県三島市の不動産情報' }];
    expect(meta.openGraph?.images).toEqual(expected);
    expect(meta.twitter?.images).toEqual(expected);
  });

  it('写真のあるページ（物件・ストーリー）は、その写真を 1200×630 の JPEG で出す', () => {
    const meta = pageMetadata({ title: '物件', description: '説明', path: '/properties/x', image: photo });
    expect(meta.openGraph?.images).toEqual([{ url: 'https://images.microcms-assets.io/assets/a/b/main.jpg?w=1200&h=630&fit=crop&fm=jpg', width: 1200, height: 630 }]);
  });
});

describe('正規の URL（canonical）', () => {
  it('既定ではページのパスを出す', () => {
    expect(pageMetadata({ title: 'a', description: 'b', path: '/about' }).alternates).toEqual({ canonical: '/about' });
  });

  it('ページ送りのある一覧は出さない', () => {
    expect(pageMetadata({ title: 'a', description: 'b', path: '/properties', canonical: false }).alternates).toBeUndefined();
  });
});

describe('ogImage', () => {
  it('写真が未設定・「画像なし」用の画像の時は undefined（サイト共通の画像に任せる）', () => {
    expect(ogImage(undefined)).toBeUndefined();
    expect(ogImage(null)).toBeUndefined();
    expect(ogImage({ url: 'https://images.microcms-assets.io/assets/a/b/placeholder-noimage.png' })).toBeUndefined();
  });
});

describe('トップページ', () => {
  it('正規の URL と og:url にトップの URL を出す', () => {
    expect(homeMetadata.alternates).toEqual({ canonical: '/' });
    expect(homeMetadata.openGraph).toMatchObject({ url: '/', siteName: 'アイ企画', title: 'アイ企画 | 静岡県三島市の不動産情報' });
  });
});

describe('説明文（description）', () => {
  it('HTML から文字だけを取り出す', () => {
    expect(plainText('<h5>出会い</h5><p>山田小学校から&nbsp;徒歩2分。</p>\n<figure><img src="a.jpg"></figure>')).toBe('出会い 山田小学校から 徒歩2分。');
    expect(plainText(undefined)).toBe('');
  });

  it('書き出しのあとに本文の冒頭を続け、全体を 120 文字に収める', () => {
    const body = `<p>${'あ'.repeat(300)}</p>`;
    const out = describeWithExcerpt('二瓶 浩一さん｜移住者。', body);
    expect(out.startsWith('二瓶 浩一さん｜移住者。あああ')).toBe(true);
    expect(out).toHaveLength(120);
    expect(out.endsWith('…')).toBe(true);
  });

  it('本文が短い時は切らない。本文が無い時は書き出しだけ', () => {
    expect(describeWithExcerpt('中古住宅。', '<p>静かな住宅地です。</p>')).toBe('中古住宅。静かな住宅地です。');
    expect(describeWithExcerpt('中古住宅。', '')).toBe('中古住宅。');
  });
});

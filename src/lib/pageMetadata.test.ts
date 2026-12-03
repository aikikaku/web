import { describe, expect, it } from 'vitest';
import { ogImage, pageMetadata } from './pageMetadata';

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

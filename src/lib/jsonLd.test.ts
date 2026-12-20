import { describe, expect, it } from 'vitest';
import { articleJsonLd, breadcrumbJsonLd, faqJsonLd, serializeJsonLd, websiteJsonLd } from './jsonLd';

describe('パンくず', () => {
  it('ページの無い分類（path なし）は載せず、番号を詰める。URL は絶対 URL', () => {
    const out = breadcrumbJsonLd([{ name: 'ホーム', path: '/' }, { name: 'アイ企画を知る' }, { name: 'ご挨拶', path: '/message' }]);
    expect(out.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'ホーム', item: 'https://www.aikikaku.net' },
      { '@type': 'ListItem', position: 2, name: 'ご挨拶', item: 'https://www.aikikaku.net/message' },
    ]);
  });
});

describe('記事', () => {
  it('見出し・写真・日付・書いた人・発行者を出す。書いた人を渡さない時はアイ企画', () => {
    const out = articleJsonLd({ headline: '暮らしを選ぶ', description: '説明', path: '/stories/x', image: 'https://images.microcms-assets.io/a.jpg', datePublished: '2026-10-01T00:00:00.000Z', dateModified: '2026-11-01T00:00:00.000Z' });
    expect(out).toMatchObject({
      '@type': 'Article',
      headline: '暮らしを選ぶ',
      url: 'https://www.aikikaku.net/stories/x',
      image: 'https://images.microcms-assets.io/a.jpg',
      datePublished: '2026-10-01T00:00:00.000Z',
      dateModified: '2026-11-01T00:00:00.000Z',
      author: { '@type': 'Organization', name: '有限会社アイ企画' },
      publisher: { '@type': 'Organization', name: '有限会社アイ企画' },
    });
  });

  it('書いた人の名前があれば人として出す。サイト内の写真は絶対 URL にする。更新日が無ければ公開日を使う', () => {
    const out = articleJsonLd({ headline: 'a', description: 'b', path: '/staff-interview', image: '/images/staff-interview/hero.jpg', datePublished: '2026-10-01T00:00:00.000Z', authorName: '宮﨑美咲' });
    expect(out.author).toEqual({ '@type': 'Person', name: '宮﨑美咲' });
    expect(out.image).toBe('https://www.aikikaku.net/images/staff-interview/hero.jpg');
    expect(out.dateModified).toBe('2026-10-01T00:00:00.000Z');
  });

  it('日付が分からない時は、日付の項目を出さない', () => {
    const out = articleJsonLd({ headline: 'a', description: 'b', path: '/staff-interview' });
    expect('datePublished' in out).toBe(false);
    expect('dateModified' in out).toBe(false);
  });
});

describe('サイト・よくある質問', () => {
  it('サイトの名前と URL', () => {
    expect(websiteJsonLd()).toMatchObject({ '@type': 'WebSite', name: 'アイ企画', url: 'https://www.aikikaku.net' });
  });

  it('質問と答えを、画面と同じ内容で出す', () => {
    const out = faqJsonLd([{ question: '物件の内見は？', answer: 'ご希望の日時をお知らせください。' }]);
    expect(out.mainEntity).toEqual([{ '@type': 'Question', name: '物件の内見は？', acceptedAnswer: { '@type': 'Answer', text: 'ご希望の日時をお知らせください。' } }]);
  });
});

describe('script に入れる文字列', () => {
  it('値に </script> が入っても script を閉じさせない。読み戻すと元の値のまま', () => {
    const data = { name: '</script><script>alert(1)</script>', note: '面積 < 100㎡' };
    const out = serializeJsonLd(data);
    expect(out).not.toContain('<');
    expect(JSON.parse(out)).toEqual(data);
  });
});

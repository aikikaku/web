import { describe, expect, it } from 'vitest';
import type { Property, Story } from '@/types/microcms';
import { toCardStory } from './storyDisplay';

const soldProperty = {
  id: 'prop-1',
  title: '加茂の家',
  status: 'sold',
  location: '静岡県三島市加茂27-13',
  documentUrl: 'https://coda.io/d/x',
  remarks: '社内メモ',
} as Property;

const story = {
  id: 's1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
  publishedAt: '2026-01-01T00:00:00.000Z',
  revisedAt: '2026-01-02T00:00:00.000Z',
  title: '暮らしのはなし',
  subtitle: '副題',
  content: '<p>本文</p>',
  thumbnail: { url: 'https://images.microcms-assets.io/t.jpg', width: 1200, height: 900 },
  images: [{ url: 'https://images.microcms-assets.io/i.jpg', width: 1200, height: 900 }],
  regions: [{ id: 'r1', name: '三島市' }],
  category: 'property',
  property: soldProperty,
} as Story;

describe('toCardStory', () => {
  it('カードに出す項目（リンク先の ID・タイトル・写真・地域・種類）は渡す', () => {
    expect(toCardStory(story)).toMatchObject({
      id: 's1',
      title: '暮らしのはなし',
      thumbnail: story.thumbnail,
      regions: story.regions,
      category: 'property',
    });
  });

  it('つないだ物件は渡さない（成約済みの所在地・物件資料の URL がページのソースに載らない）', () => {
    const card = toCardStory(story);
    expect(card).not.toHaveProperty('property');
    const source = JSON.stringify(card);
    for (const secret of ['加茂27-13', 'coda.io', '社内メモ']) expect(source).not.toContain(secret);
  });

  it('カードに出さない本文・写真は渡さない', () => {
    const card = toCardStory(story);
    expect(card.content).toBe('');
    expect(card).not.toHaveProperty('images');
    expect(card).not.toHaveProperty('subtitle');
  });
});

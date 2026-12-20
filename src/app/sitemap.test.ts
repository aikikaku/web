import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getProperties: vi.fn(),
  getStories: vi.fn(),
}));

vi.mock('@/lib/microcms/queries', () => ({
  getProperties: mocks.getProperties,
  getStories: mocks.getStories,
}));

import sitemap from './sitemap';

const entry = (id: string, webListing?: string[]) => ({
  id,
  updatedAt: '2026-10-01T00:00:00.000Z',
  webListing,
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getStories.mockResolvedValue({ contents: [], totalCount: 0 });
});

describe('sitemap', () => {
  it('webListing が未設定・空配列・別値の物件は載せ、docsOnly は載せない', async () => {
    mocks.getProperties.mockResolvedValue({
      contents: [
        entry('unset'),
        entry('empty', []),
        entry('other', ['public']),
        entry('docs', ['docsOnly']),
      ],
      totalCount: 4,
    });

    const urls = (await sitemap()).map((item) => item.url);
    expect(urls.some((url) => url.endsWith('/properties/unset'))).toBe(true);
    expect(urls.some((url) => url.endsWith('/properties/empty'))).toBe(true);
    expect(urls.some((url) => url.endsWith('/properties/other'))).toBe(true);
    expect(urls.some((url) => url.endsWith('/properties/docs'))).toBe(false);
  });
});

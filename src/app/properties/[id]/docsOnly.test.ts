import { isValidElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Property } from '@/types/microcms';

const mocks = vi.hoisted(() => ({
  getProperty: vi.fn(),
  getProperties: vi.fn(),
  notFound: vi.fn(),
}));

vi.mock('next/headers', () => ({
  draftMode: async () => ({ isEnabled: false }),
  cookies: async () => ({ get: () => undefined }),
}));

vi.mock('next/navigation', () => ({
  notFound: () => {
    mocks.notFound();
    throw new Error('NEXT_NOT_FOUND');
  },
}));

vi.mock('next/cache', () => ({
  unstable_noStore: () => {},
}));

vi.mock('@/lib/microcms/queries', () => ({
  getProperty: mocks.getProperty,
  getProperties: mocks.getProperties,
}));

import PropertyPage, { generateMetadata } from './page';

function collectText(node: ReactNode, out: string[] = []): string[] {
  if (typeof node === 'string' || typeof node === 'number') {
    out.push(String(node));
    return out;
  }
  if (Array.isArray(node)) {
    for (const child of node) collectText(child, out);
    return out;
  }
  if (!isValidElement<{ children?: ReactNode; properties?: { id: string }[] }>(node)) return out;
  if (node.props.properties) {
    for (const property of node.props.properties) out.push(property.id);
  }
  collectText(node.props.children, out);
  return out;
}

const base = (overrides: Partial<Property> = {}): Property =>
  ({
    id: 'prop-visible',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    publishedAt: '2026-10-01T00:00:00.000Z',
    revisedAt: '2026-10-01T00:00:00.000Z',
    title: '掲載する物件',
    category: 'property',
    type: 'sell',
    status: 'available',
    ...overrides,
  }) as Property;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getProperties.mockResolvedValue({ contents: [], totalCount: 0, offset: 0, limit: 100 });
});

describe('物件詳細の HP掲載', () => {
  it.each([
    ['未設定', undefined],
    ['空配列', []],
    ['別値', ['public']],
  ] as const)('webListing が%sなら詳細を出す', async (_label, webListing) => {
    mocks.getProperty.mockResolvedValue(base({ webListing: webListing as Property['webListing'] }));

    const meta = await generateMetadata({ params: Promise.resolve({ id: 'prop-visible' }) });
    expect(meta.title).toBe('掲載する物件');

    await PropertyPage({ params: Promise.resolve({ id: 'prop-visible' }) });
    expect(mocks.notFound).not.toHaveBeenCalled();
  });

  it('docsOnly の物件 ID で直接開いても 404 にする', async () => {
    mocks.getProperty.mockResolvedValue(base({ id: 'prop-docs', title: '資料のみ', webListing: ['docsOnly'] }));

    const meta = await generateMetadata({ params: Promise.resolve({ id: 'prop-docs' }) });
    expect(meta.title).toBe('物件が見つかりません');

    await expect(PropertyPage({ params: Promise.resolve({ id: 'prop-docs' }) })).rejects.toThrow('NEXT_NOT_FOUND');
    expect(mocks.notFound).toHaveBeenCalled();
  });

  it('関連物件（もっと物件を見る）から docsOnly を除く', async () => {
    mocks.getProperty.mockResolvedValue(base());
    mocks.getProperties.mockResolvedValue({
      contents: [
        base({ id: 'related-unset', title: '未設定' }),
        base({ id: 'related-empty', title: '空', webListing: [] }),
        base({ id: 'related-docs', title: '資料のみ', webListing: ['docsOnly'] }),
      ],
      totalCount: 3,
      offset: 0,
      limit: 100,
    });

    const tree = await PropertyPage({ params: Promise.resolve({ id: 'prop-visible' }) });
    const text = collectText(tree).join(' ');
    expect(text).toContain('related-unset');
    expect(text).toContain('related-empty');
    expect(text).not.toContain('related-docs');
  });
});

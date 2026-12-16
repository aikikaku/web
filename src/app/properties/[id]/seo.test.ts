import { isValidElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Property } from '@/types/microcms';

const mocks = vi.hoisted(() => ({
  getProperty: vi.fn(),
  getProperties: vi.fn(),
}));

vi.mock('next/headers', () => ({
  draftMode: async () => ({ isEnabled: false }),
  cookies: async () => ({ get: () => undefined }),
}));

vi.mock('next/navigation', () => ({
  notFound: () => {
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

function collectJsonLd(node: ReactNode, out: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(node)) {
    for (const child of node) collectJsonLd(child, out);
    return out;
  }
  if (!isValidElement<{ type?: string; dangerouslySetInnerHTML?: { __html?: string }; children?: ReactNode }>(node)) {
    return out;
  }
  if (node.type === 'script' && node.props.type === 'application/ld+json' && node.props.dangerouslySetInnerHTML?.__html) {
    const parsed = JSON.parse(node.props.dangerouslySetInnerHTML.__html);
    if (Array.isArray(parsed)) out.push(...parsed);
    else out.push(parsed);
  }
  collectJsonLd(node.props.children, out);
  return out;
}

const baseProperty: Property = {
  id: 'prop-seo-1',
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
  publishedAt: '2026-10-01T00:00:00.000Z',
  title: '旭ヶ丘の中古住宅',
  category: 'property',
  type: 'sell',
  label: '中古住宅',
  status: 'available',
  location: '三島市旭ヶ丘27-11',
  layout: '4LDK',
  price: 38_000_000,
  nearestStation: '三島駅 バス10分',
  regions: [{ id: 'r1', name: '旭ヶ丘', createdAt: '', updatedAt: '', publishedAt: '', revisedAt: '' }],
  description: '<h5>この家との出会い</h5><p>山田小学校から徒歩2分の静かな住宅地です。</p>',
} as Property;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getProperties.mockResolvedValue({ contents: [], totalCount: 0, offset: 0, limit: 100 });
});

describe('物件ページの SEO 出力（成約済みの非公開情報保護）', () => {
  it('成約済みの物件は、description にも構造化データ（RealEstateListing）にも所在地と価格を出さない', async () => {
    mocks.getProperty.mockResolvedValue({ ...baseProperty, status: 'sold' });

    const meta = await generateMetadata({ params: Promise.resolve({ id: baseProperty.id }) });
    const description = String(meta.description ?? '');
    expect(description).not.toContain('27-11');
    expect(description).not.toContain('3,800');
    expect(description).toContain('成約済み');

    const tree = await PropertyPage({ params: Promise.resolve({ id: baseProperty.id }) });
    const blocks = collectJsonLd(tree);
    const listing = blocks.find((b) => b['@type'] === 'RealEstateListing');
    expect(listing).toBeDefined();
    expect(listing).not.toHaveProperty('address');
    expect(listing).not.toHaveProperty('offers');
    const serialized = JSON.stringify(listing);
    expect(serialized).not.toContain('27-11');
    expect(serialized).not.toContain('38000000');
  });

  it('案内中の物件は、canonical と所在地・価格を description・構造化データの両方に出す', async () => {
    mocks.getProperty.mockResolvedValue({ ...baseProperty, status: 'available' });

    const meta = await generateMetadata({ params: Promise.resolve({ id: baseProperty.id }) });
    expect(meta.alternates).toEqual({ canonical: `/properties/${baseProperty.id}` });
    expect(String(meta.description ?? '')).toContain('三島市旭ヶ丘27-11');
    expect(String(meta.description ?? '')).toContain('3,800万円');

    const tree = await PropertyPage({ params: Promise.resolve({ id: baseProperty.id }) });
    const blocks = collectJsonLd(tree);
    const listing = blocks.find((b) => b['@type'] === 'RealEstateListing');
    expect(listing).toMatchObject({
      '@type': 'RealEstateListing',
      address: { streetAddress: '三島市旭ヶ丘27-11' },
      offers: { price: 38_000_000, priceCurrency: 'JPY' },
    });
  });
});

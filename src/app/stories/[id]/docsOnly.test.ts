import { isValidElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Property, Story } from '@/types/microcms';

const mocks = vi.hoisted(() => ({
  getStory: vi.fn(),
  getStories: vi.fn(),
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

vi.mock('@/lib/microcms/queries', () => ({
  getStory: mocks.getStory,
  getStories: mocks.getStories,
}));

import StoryPage from './page';

function collectHrefs(node: ReactNode, out: string[] = []): string[] {
  if (Array.isArray(node)) {
    for (const child of node) collectHrefs(child, out);
    return out;
  }
  if (!isValidElement<{ href?: string; children?: ReactNode }>(node)) return out;
  if (typeof node.props.href === 'string') out.push(node.props.href);
  collectHrefs(node.props.children, out);
  return out;
}

const relatedProperty = (overrides: Partial<Property> = {}): Property =>
  ({
    id: 'prop-1',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    publishedAt: '2026-10-01T00:00:00.000Z',
    revisedAt: '2026-10-01T00:00:00.000Z',
    title: '関連物件',
    category: 'property',
    type: 'sell',
    status: 'available',
    ...overrides,
  }) as Property;

const story = (property?: Property): Story =>
  ({
    id: 'story-1',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    publishedAt: '2026-10-01T00:00:00.000Z',
    revisedAt: '2026-10-01T00:00:00.000Z',
    title: '物件のつづき',
    category: 'property',
    content: '<p>本文</p>',
    thumbnail: { url: '/images/mock/story-1.jpg' },
    property,
  }) as Story;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getStories.mockResolvedValue({ contents: [], totalCount: 0, offset: 0, limit: 3 });
});

describe('ストーリー詳細の関連物件', () => {
  it.each([
    ['未設定', undefined],
    ['空配列', []],
    ['別値', ['public']],
  ] as const)('webListing が%sの物件リンクは出す', async (_label, webListing) => {
    mocks.getStory.mockResolvedValue(story(relatedProperty({ webListing: webListing as Property['webListing'] })));
    const tree = await StoryPage({ params: Promise.resolve({ id: 'story-1' }) });
    expect(collectHrefs(tree)).toContain('/properties/prop-1');
  });

  it('docsOnly の関連物件リンクは出さない', async () => {
    mocks.getStory.mockResolvedValue(story(relatedProperty({ id: 'prop-docs', webListing: ['docsOnly'] })));
    const tree = await StoryPage({ params: Promise.resolve({ id: 'story-1' }) });
    expect(collectHrefs(tree)).not.toContain('/properties/prop-docs');
  });
});

import { isValidElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Property } from '@/types/microcms';
import PropertySummary from './PropertySummary';

const mocks = vi.hoisted(() => ({
  getProperty: vi.fn(),
}));

vi.mock('@/lib/microcms/queries', () => ({
  getProperty: mocks.getProperty,
}));

import ContactPage from './page';

function hasElementOfType(node: ReactNode, target: unknown): boolean {
  if (Array.isArray(node)) return node.some((child) => hasElementOfType(child, target));
  if (!isValidElement<{ children?: ReactNode }>(node)) return false;
  if (node.type === target) return true;
  return hasElementOfType(node.props.children, target);
}

const property = (overrides: Partial<Property> = {}): Property =>
  ({
    id: 'prop-1',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    publishedAt: '2026-10-01T00:00:00.000Z',
    revisedAt: '2026-10-01T00:00:00.000Z',
    title: '問い合わせ対象の物件',
    category: 'property',
    type: 'sell',
    status: 'available',
    location: '三島市',
    ...overrides,
  }) as Property;

beforeEach(() => {
  vi.clearAllMocks();
});

describe('お問い合わせの HP掲載', () => {
  it.each([
    ['未設定', undefined],
    ['空配列', []],
    ['別値', ['public']],
  ] as const)('webListing が%sなら物件カードを出す', async (_label, webListing) => {
    mocks.getProperty.mockResolvedValue(property({ webListing: webListing as Property['webListing'] }));
    const tree = await ContactPage({ searchParams: Promise.resolve({ property: 'prop-1' }) });
    expect(hasElementOfType(tree, PropertySummary)).toBe(true);
  });

  it('docsOnly の物件は存在しない物件と同じ扱いにする', async () => {
    mocks.getProperty.mockResolvedValue(property({ id: 'prop-docs', webListing: ['docsOnly'] }));
    const tree = await ContactPage({ searchParams: Promise.resolve({ property: 'prop-docs' }) });
    expect(hasElementOfType(tree, PropertySummary)).toBe(false);
  });
});

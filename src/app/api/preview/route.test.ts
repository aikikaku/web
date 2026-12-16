import { isValidElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { PREVIEW_COOKIE } from '@/lib/microcms/preview';
import PreviewBar from '@/components/common/PreviewBar';
import type { Property, Story } from '@/types/microcms';

class RedirectSignal extends Error {
  constructor(readonly url: string) {
    super(`NEXT_REDIRECT:${url}`);
  }
}

class NotFoundSignal extends Error {
  constructor() {
    super('NEXT_NOT_FOUND');
  }
}

const mocks = vi.hoisted(() => ({
  draftModeEnabled: false,
  enableDraftMode: vi.fn(),
  disableDraftMode: vi.fn(),
  cookieStore: new Map<string, string>(),
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
  redirect: vi.fn(),
  notFound: vi.fn(),
  getProperty: vi.fn(),
  getProperties: vi.fn(),
  getStory: vi.fn(),
  getStories: vi.fn(),
}));

vi.mock('next/headers', () => ({
  draftMode: async () => ({
    isEnabled: mocks.draftModeEnabled,
    enable: mocks.enableDraftMode,
    disable: mocks.disableDraftMode,
  }),
  cookies: async () => ({
    get: (name: string) => {
      const value = mocks.cookieStore.get(name);
      return value === undefined ? undefined : { name, value };
    },
    set: mocks.setCookie,
    delete: mocks.deleteCookie,
  }),
}));

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    mocks.redirect(url);
    throw new RedirectSignal(url);
  },
  notFound: () => {
    mocks.notFound();
    throw new NotFoundSignal();
  },
}));

vi.mock('next/cache', () => ({
  unstable_noStore: () => {},
}));

vi.mock('@/lib/microcms/queries', () => ({
  getProperty: mocks.getProperty,
  getProperties: mocks.getProperties,
  getStory: mocks.getStory,
  getStories: mocks.getStories,
}));

import { GET } from './route';
import PropertyPage, { generateMetadata as generatePropertyMetadata } from '@/app/properties/[id]/page';
import StoryPage, { generateMetadata as generateStoryMetadata } from '@/app/stories/[id]/page';

function hasElementOfType(node: ReactNode, target: unknown): boolean {
  if (Array.isArray(node)) return node.some((child) => hasElementOfType(child, target));
  if (!isValidElement<{ children?: ReactNode }>(node)) return false;
  if (node.type === target) return true;
  return hasElementOfType(node.props.children, target);
}

const sampleProperty = (overrides: Partial<Property> = {}): Property =>
  ({
    id: 'prop-1',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    publishedAt: '2026-10-01T00:00:00.000Z',
    title: '公開中の物件',
    category: 'property',
    type: 'sell',
    status: 'available',
    location: '三島市旭ヶ丘1-1',
    price: 38_000_000,
    ...overrides,
  }) as Property;

const sampleStory = (overrides: Partial<Story> = {}): Story =>
  ({
    id: 'story-1',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-10-01T00:00:00.000Z',
    publishedAt: '2026-10-01T00:00:00.000Z',
    title: '公開中のストーリー',
    subtitle: '三島での暮らし',
    category: 'daily',
    content: '<p>本文です。</p>',
    ...overrides,
  }) as Story;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.draftModeEnabled = false;
  mocks.cookieStore.clear();
  mocks.getProperties.mockResolvedValue({ contents: [], totalCount: 0, offset: 0, limit: 100 });
  mocks.getStories.mockResolvedValue({ contents: [], totalCount: 0, offset: 0, limit: 3 });
});

describe('GET /api/preview', () => {
  it('公開中で下書きのない記事（draftKey が空または未指定）は 400 にせず、プレビューを解除して公開ページへ移る', async () => {
    for (const [query, expectedPath] of [
      ['endpoint=stories&id=nakabito-people-1&draftKey=', '/stories/nakabito-people-1'],
      ['endpoint=properties&id=prop-1&draftKey=', '/properties/prop-1'],
      ['endpoint=properties&id=prop-1', '/properties/prop-1'],
    ] as const) {
      vi.clearAllMocks();
      const request = new NextRequest(`https://www.aikikaku.net/api/preview?${query}`);
      await expect(GET(request)).rejects.toMatchObject({ url: expectedPath });
      expect(mocks.disableDraftMode).toHaveBeenCalledTimes(1);
      expect(mocks.deleteCookie).toHaveBeenCalledWith(PREVIEW_COOKIE);
      expect(mocks.enableDraftMode).not.toHaveBeenCalled();
      expect(mocks.getProperty).not.toHaveBeenCalled();
      expect(mocks.getStory).not.toHaveBeenCalled();
    }
  });

  it('draftKey があるときは下書きの取得を確かめてから Draft Mode と cookie を有効にし、記事ページへ移る', async () => {
    mocks.getProperty.mockResolvedValue(sampleProperty({ id: 'prop-1', title: '下書き物件' }));
    const request = new NextRequest('https://www.aikikaku.net/api/preview?endpoint=properties&id=prop-1&draftKey=Key_1');

    await expect(GET(request)).rejects.toMatchObject({ url: '/properties/prop-1' });
    expect(mocks.getProperty).toHaveBeenCalledWith('prop-1', 'Key_1');
    expect(mocks.enableDraftMode).toHaveBeenCalledTimes(1);
    expect(mocks.setCookie).toHaveBeenCalledWith(
      PREVIEW_COOKIE,
      'properties:prop-1:Key_1',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }),
    );
  });

  it('不正な endpoint・id・draftKey は 400 を返す', async () => {
    for (const query of [
      'endpoint=regions&id=abc&draftKey=key1',
      'endpoint=properties&id=&draftKey=',
      'endpoint=properties&id=prop-1&draftKey=bad:key',
    ]) {
      const response = await GET(new NextRequest(`https://www.aikikaku.net/api/preview?${query}`));
      expect(response.status).toBe(400);
    }
  });

  it('下書きが microCMS から取れないときは 404 を返し、Draft Mode を有効にしない', async () => {
    mocks.getStory.mockRejectedValue(new Error('404'));
    const response = await GET(
      new NextRequest('https://www.aikikaku.net/api/preview?endpoint=stories&id=story-1&draftKey=expired'),
    );

    expect(response.status).toBe(404);
    expect(mocks.enableDraftMode).not.toHaveBeenCalled();
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });
});

describe('下書きプレビューのフォールバック（期限切れ・公開済みの draftKey）', () => {
  it('物件ページ: 下書き取得に失敗したら 404 にせず公開中の物件を出し、プレビュー帯は出さない', async () => {
    mocks.draftModeEnabled = true;
    mocks.cookieStore.set(PREVIEW_COOKIE, 'properties:prop-1:stale-key');
    mocks.getProperty.mockImplementation(async (_id: string, draftKey?: string) => {
      if (draftKey) throw new Error('draft not found');
      return sampleProperty({ title: '公開中の物件' });
    });

    const meta = await generatePropertyMetadata({ params: Promise.resolve({ id: 'prop-1' }) });
    expect(meta.title).toBe('公開中の物件');

    const tree = await PropertyPage({ params: Promise.resolve({ id: 'prop-1' }) });
    expect(mocks.notFound).not.toHaveBeenCalled();
    expect(hasElementOfType(tree, PreviewBar)).toBe(false);
  });

  it('物件ページ: 下書きを取得できたときだけ下書き内容とプレビュー帯を出す', async () => {
    mocks.draftModeEnabled = true;
    mocks.cookieStore.set(PREVIEW_COOKIE, 'properties:prop-1:valid-key');
    mocks.getProperty.mockImplementation(async (_id: string, draftKey?: string) =>
      sampleProperty({ title: draftKey ? '下書きの物件' : '公開中の物件' }),
    );

    const meta = await generatePropertyMetadata({ params: Promise.resolve({ id: 'prop-1' }) });
    expect(meta.title).toBe('下書きの物件');

    const tree = await PropertyPage({ params: Promise.resolve({ id: 'prop-1' }) });
    expect(hasElementOfType(tree, PreviewBar)).toBe(true);
  });

  it('ストーリーページ: 下書き取得に失敗したら 404 にせず公開中のストーリーを出し、プレビュー帯は出さない', async () => {
    mocks.draftModeEnabled = true;
    mocks.cookieStore.set(PREVIEW_COOKIE, 'stories:story-1:stale-key');
    mocks.getStory.mockImplementation(async (_id: string, draftKey?: string) => {
      if (draftKey) throw new Error('draft not found');
      return sampleStory({ title: '公開中のストーリー' });
    });

    const meta = await generateStoryMetadata({ params: Promise.resolve({ id: 'story-1' }) });
    expect(meta.title).toBe('公開中のストーリー');

    const tree = await StoryPage({ params: Promise.resolve({ id: 'story-1' }) });
    expect(mocks.notFound).not.toHaveBeenCalled();
    expect(hasElementOfType(tree, PreviewBar)).toBe(false);
  });

  it('ストーリーページ: 下書きを取得できたときだけ下書き内容とプレビュー帯を出す', async () => {
    mocks.draftModeEnabled = true;
    mocks.cookieStore.set(PREVIEW_COOKIE, 'stories:story-1:valid-key');
    mocks.getStory.mockImplementation(async (_id: string, draftKey?: string) =>
      sampleStory({ title: draftKey ? '下書きのストーリー' : '公開中のストーリー' }),
    );

    const meta = await generateStoryMetadata({ params: Promise.resolve({ id: 'story-1' }) });
    expect(meta.title).toBe('下書きのストーリー');

    const tree = await StoryPage({ params: Promise.resolve({ id: 'story-1' }) });
    expect(hasElementOfType(tree, PreviewBar)).toBe(true);
  });
});

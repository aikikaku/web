import { describe, expect, it } from 'vitest';
import {
  PUBLIC_WEB_LISTING_FILTER,
  excludeDocsOnlyFromList,
  excludeDocsOnlyProperties,
  isDocsOnlyProperty,
  publicPropertyListQueries,
  withPublicWebListingFilter,
  withWebListingField,
} from './webListing';
import { mockGetProperties, mockGetProperty, mockProperties } from './mock/data';
import type { Property } from '@/types/microcms';

const property = (fields: Partial<Property>) => fields as Property;

describe('isDocsOnlyProperty', () => {
  it('webListing が未設定なら HP に出す', () => {
    expect(isDocsOnlyProperty(property({}))).toBe(false);
    expect(isDocsOnlyProperty(property({ webListing: undefined }))).toBe(false);
  });

  it('webListing が空配列なら HP に出す', () => {
    expect(isDocsOnlyProperty(property({ webListing: [] }))).toBe(false);
  });

  it('docsOnly 以外の値なら HP に出す', () => {
    expect(isDocsOnlyProperty(property({ webListing: ['public'] }))).toBe(false);
  });

  it('docsOnly を含むときは HP に出さない', () => {
    expect(isDocsOnlyProperty(property({ webListing: ['docsOnly'] }))).toBe(true);
    expect(isDocsOnlyProperty(property({ webListing: ['public', 'docsOnly'] }))).toBe(true);
  });
});

describe('withPublicWebListingFilter', () => {
  it('既存フィルタが無いときは HP 掲載の条件だけを返す', () => {
    expect(withPublicWebListingFilter()).toBe(PUBLIC_WEB_LISTING_FILTER);
    expect(withPublicWebListingFilter('')).toBe(PUBLIC_WEB_LISTING_FILTER);
  });

  it('既存フィルタがあるときは [and] でつなぐ', () => {
    expect(withPublicWebListingFilter('(status[contains]available[or]status[contains]negotiating)')).toBe(
      `(status[contains]available[or]status[contains]negotiating)[and]${PUBLIC_WEB_LISTING_FILTER}`,
    );
  });

  it('すでに同じ条件があるときは重ねない', () => {
    const already = `status[contains]available[and]${PUBLIC_WEB_LISTING_FILTER}`;
    expect(withPublicWebListingFilter(already)).toBe(already);
  });
});

describe('publicPropertyListQueries', () => {
  it('filters と fields に HP 掲載の条件を足す', () => {
    expect(publicPropertyListQueries({ limit: 6, filters: 'status[contains]available', fields: 'id' })).toEqual({
      limit: 6,
      filters: `status[contains]available[and]${PUBLIC_WEB_LISTING_FILTER}`,
      fields: 'id,webListing',
    });
  });

  it('fields にすでに webListing があるときは足さない', () => {
    expect(withWebListingField('id,updatedAt,webListing')).toBe('id,updatedAt,webListing');
  });
});

describe('excludeDocsOnlyProperties', () => {
  const listed = [
    property({ id: 'unset' }),
    property({ id: 'empty', webListing: [] }),
    property({ id: 'other', webListing: ['public'] }),
    property({ id: 'docs', webListing: ['docsOnly'] }),
  ];

  it('未設定・空配列・別値は残し、docsOnly だけ除く', () => {
    expect(excludeDocsOnlyProperties(listed).map((p) => p.id)).toEqual(['unset', 'empty', 'other']);
  });

  it('一覧レスポンスからも docsOnly を除き、件数を合わせる', () => {
    const result = excludeDocsOnlyFromList({ contents: listed, totalCount: 4, offset: 0, limit: 4 });
    expect(result.contents.map((p) => p.id)).toEqual(['unset', 'empty', 'other']);
    expect(result.totalCount).toBe(3);
  });
});

describe('モックの物件一覧', () => {
  it('未設定・空配列の物件は一覧に出し、docsOnly は出さない', () => {
    const ids = mockGetProperties({ limit: 100 }).contents.map((p) => p.id);
    expect(ids).toContain('prop-1');
    expect(ids).toContain('prop-12');
    expect(ids).not.toContain('prop-docs-only');
    expect(mockProperties.some((p) => p.id === 'prop-docs-only' && p.webListing?.includes('docsOnly'))).toBe(true);
  });

  it('検索 q でも docsOnly は出さない', () => {
    const ids = mockGetProperties({ q: '資料のみ', limit: 100 }).contents.map((p) => p.id);
    expect(ids).not.toContain('prop-docs-only');
  });

  it('詳細取得では docsOnly の物件自体は返る（ページ側で 404 にする）', () => {
    expect(mockGetProperty('prop-docs-only')?.webListing).toEqual(['docsOnly']);
    expect(mockGetProperty('prop-12')?.webListing).toEqual([]);
    expect(mockGetProperty('prop-1')?.webListing).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import { fromPreviewCookie, parsePreviewTarget, previewPath, safeReturnPath, toPreviewCookie } from './preview';

describe('parsePreviewTarget', () => {
  it('物件とストーリーの URL を受け付ける', () => {
    expect(parsePreviewTarget({ endpoint: 'properties', id: 'abc-123', draftKey: 'Xy_9' })).toEqual({
      endpoint: 'properties',
      id: 'abc-123',
      draftKey: 'Xy_9',
    });
    expect(parsePreviewTarget({ endpoint: 'stories', id: 'abc', draftKey: 'key' })?.endpoint).toBe('stories');
  });

  it('プレビューしない API・足りない値・パスや cookie を壊す文字は受け付けない', () => {
    expect(parsePreviewTarget({ endpoint: 'regions', id: 'abc', draftKey: 'key' })).toBeNull();
    expect(parsePreviewTarget({ endpoint: 'toString', id: 'abc', draftKey: 'key' })).toBeNull();
    expect(parsePreviewTarget({ endpoint: 'properties', id: null, draftKey: 'key' })).toBeNull();
    expect(parsePreviewTarget({ endpoint: 'properties', id: 'abc', draftKey: '' })).toBeNull();
    expect(parsePreviewTarget({ endpoint: 'properties', id: '../admin', draftKey: 'key' })).toBeNull();
    expect(parsePreviewTarget({ endpoint: 'properties', id: 'abc', draftKey: 'a:b' })).toBeNull();
  });
});

describe('previewPath', () => {
  it('記事のページのパスにする', () => {
    expect(previewPath({ endpoint: 'properties', id: 'abc' })).toBe('/properties/abc');
    expect(previewPath({ endpoint: 'stories', id: 'abc' })).toBe('/stories/abc');
  });
});

describe('cookie の値', () => {
  it('入れた記事と draftKey がそのまま戻る', () => {
    const target = { endpoint: 'stories', id: 'abc', draftKey: 'key-1' } as const;
    expect(fromPreviewCookie(toPreviewCookie(target))).toEqual(target);
  });

  it('無い・形が違う値は null', () => {
    expect(fromPreviewCookie(undefined)).toBeNull();
    expect(fromPreviewCookie('stories:abc')).toBeNull();
    expect(fromPreviewCookie('stories:abc:key:extra')).toBeNull();
  });
});

describe('safeReturnPath', () => {
  it('サイト内のパスだけ通し、それ以外はトップへ', () => {
    expect(safeReturnPath('/properties/abc')).toBe('/properties/abc');
    expect(safeReturnPath('/')).toBe('/');
    expect(safeReturnPath('//evil.example.com')).toBe('/');
    expect(safeReturnPath('https://evil.example.com')).toBe('/');
    expect(safeReturnPath('/properties/../x')).toBe('/');
    expect(safeReturnPath(null)).toBe('/');
  });
});

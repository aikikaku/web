import { describe, expect, it } from 'vitest';
import { isContentId } from './contentId';

describe('microCMS のコンテンツ ID', () => {
  it('英数字・ハイフン・アンダースコアだけを通す', () => {
    expect(isContentId('ewucfk8ky8')).toBe(true);
    expect(isContentId('mishima-kamo_18-7')).toBe(true);
  });

  it('URL のパスや問い合わせ条件を書き換えられる文字は通さない', () => {
    for (const id of ['', '../customer-voices', 'abc?draftKey=x', 'abc/def', 'abc#x', 'a b', 'あ', 'a'.repeat(101)]) {
      expect(isContentId(id)).toBe(false);
    }
    expect(isContentId(undefined)).toBe(false);
    expect(isContentId(['abc'])).toBe(false);
  });
});

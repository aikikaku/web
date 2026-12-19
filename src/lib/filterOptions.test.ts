import { describe, expect, it } from 'vitest';
import { firstParam, parsePropertyTypes } from './filterOptions';

describe('物件の種別（URL の types）', () => {
  it('選べる値だけを、決まった並びで取り出す', () => {
    expect(parsePropertyTypes('rent_land,sell_property')).toEqual(['sell_property', 'rent_land']);
  });

  it('決めた値以外は捨てる（microCMS の絞り込み式に記号を入れさせない）', () => {
    expect(parsePropertyTypes('sell_property)[or](status[contains]sold')).toEqual([]);
    expect(parsePropertyTypes('sell_x,x_land,sell,_,')).toEqual([]);
  });

  it('値が無い・文字列でないときは空', () => {
    expect(parsePropertyTypes(undefined)).toEqual([]);
    expect(parsePropertyTypes({ a: 1 })).toEqual([]);
  });

  it('同じ名前が重なって配列で届いたら、最初の値を使う', () => {
    expect(parsePropertyTypes(['sell_land,rent_land', 'sell_property'])).toEqual(['sell_land', 'rent_land']);
    expect(firstParam(['a', 'b'])).toBe('a');
    expect(firstParam('a')).toBe('a');
    expect(firstParam(undefined)).toBeUndefined();
  });
});

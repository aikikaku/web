import { describe, expect, it } from 'vitest';
import { hideSoldLotNumber } from './soldLotNumber';
import type { Property } from '@/types/microcms';

const sold = (fields: Partial<Property>) => hideSoldLotNumber({ status: 'sold', ...fields } as Property);

describe('成約済みの題名', () => {
  // 公開リポジトリなので、町名・番地は架空のもの。書き方は microCMS に実際にある形
  it.each([
    ['見本市青葉12-34 中古住宅', '見本市青葉 中古住宅'],
    ['見本市青葉12番3南側区画 売土地', '見本市青葉 売土地'],
    ['見本市青葉1234 売土地', '見本市青葉 売土地'],
    ['見本市青葉町12番3号 マンション', '見本市青葉町 マンション'],
    ['見本市青葉123-4他 売土地', '見本市青葉 売土地'],
    ['見本市青葉123番4他5筆 売土地', '見本市青葉 売土地'],
    ['見本市青葉123番4、123番5 売土地', '見本市青葉 売土地'],
    ['見本市青葉12番3・12番4・12番56 売工場兼住宅', '見本市青葉 売工場兼住宅'],
    ['見本市青葉高原別荘地B-123 中古住宅', '見本市青葉高原別荘地 中古住宅'],
    ['見本市青葉 12番地の34 中古住宅', '見本市青葉 中古住宅'],
    ['見本市青葉１２－３４　中古住宅', '見本市青葉　中古住宅'],
    ['中古住宅（青葉12-34）', '中古住宅（青葉）'],
    ['中古住宅（12-34）', '中古住宅'],
  ])('%s → %s', (title, expected) => {
    expect(sold({ title }).title).toBe(expected);
  });

  it('丁目は残し、その後ろの番地だけを外す', () => {
    expect(sold({ title: '見本市青葉台2丁目34番5 売土地' }).title).toBe('見本市青葉台2丁目 売土地');
    expect(sold({ title: '見本市青葉二丁目3-45 売土地' }).title).toBe('見本市青葉二丁目 売土地');
  });

  it('坪数・建物名・番地の無い題名は変えない', () => {
    for (const title of ['見本市青葉 売土地（123.45坪）', '見本市青葉一丁目 売土地（30坪）', '見本市青葉 サンプルハイツⅡ マンション', '見本市青葉 中古住宅']) {
      expect(sold({ title }).title).toBe(title);
    }
  });
});

describe('成約済みの本文', () => {
  it('その物件の番地だけを外す。書き方（12番3 / 12-3 / 全角）が違っても外す', () => {
    const property = sold({
      title: '見本市青葉12番3 売土地',
      description: '<p>見本市青葉12-3の約73.04坪の敷地です。青葉１２番地３。駅から徒歩5-10分、112-3と12-30は別の番号。</p>',
    });
    expect(property.description).toBe('<p>見本市青葉の約73.04坪の敷地です。青葉。駅から徒歩5-10分、112-3と12-30は別の番号。</p>');
  });

  it('並んだ番地は、区切りごと外す（題名に無くても、所在地にあれば外す）', () => {
    const property = sold({
      title: '見本市青葉123-4他 売土地',
      location: '静岡県見本市青葉123-4、123-5、234-6',
      description: '<p>地番：見本市青葉123-4、123-5、234-6</p>',
    });
    expect(property.description).toBe('<p>地番：見本市青葉</p>');
  });

  it('写真の URL などタグの中は変えない', () => {
    const description = '<p><img src="https://images.microcms-assets.io/a/12-34.jpg"></p>';
    expect(sold({ title: '見本市青葉12-34 中古住宅', description }).description).toBe(description);
  });
});

describe('対象', () => {
  it('案内中・商談中は変えない', () => {
    for (const status of ['available', 'negotiating'] as const) {
      const property = { status, title: '見本市青葉12-34 中古住宅', description: '<p>青葉12-34</p>' } as Property;
      expect(hideSoldLotNumber(property)).toEqual(property);
    }
  });

  it('所在地の欄は変えない（社内の問い合わせ記録に使う）', () => {
    expect(sold({ title: '見本市青葉12-34 中古住宅', location: '静岡県見本市青葉12-34' }).location).toBe('静岡県見本市青葉12-34');
  });

  it('題名・本文を取っていない時（fields を絞った取得）も動く', () => {
    expect(sold({ id: 'abc' })).toEqual({ status: 'sold', id: 'abc' });
  });
});

import { describe, expect, it } from 'vitest';
import {
  GALLERY_MAX_IMAGES,
  formatConstructionDate,
  formatPropertyPrice,
  formatYen,
  formatYenText,
  getGalleryImages,
  propertyLocationLabel,
  propertyMetaDescription,
  toCardProperty,
  toPickupProperty,
} from './propertyDisplay';
import type { Property } from '@/types/microcms';

const property = (fields: Partial<Property>) => fields as Property;

describe('formatYen', () => {
  it('円を万円にする', () => {
    expect(formatYen(38_000_000)).toEqual({ amount: '3,800', unit: '万円' });
    expect(formatYen(3_100_000)).toEqual({ amount: '310', unit: '万円' });
  });

  it('1万円に満たない端数は小数で出す', () => {
    expect(formatYen(38_005_000)).toEqual({ amount: '3,800.5', unit: '万円' });
  });

  it('1億円以上は億と万に分ける', () => {
    expect(formatYen(120_000_000)).toEqual({ amount: '1億2,000', unit: '万円' });
    expect(formatYen(100_000_000)).toEqual({ amount: '1', unit: '億円' });
  });

  it('formatYenText は数字と単位をつなげる', () => {
    expect(formatYenText(38_000_000)).toBe('3,800万円');
    expect(formatYenText(100_000_000)).toBe('1億円');
  });
});

describe('formatConstructionDate', () => {
  it('先頭が「築」でない値には「築」を付ける', () => {
    expect(formatConstructionDate('58年')).toBe('築58年');
    expect(formatConstructionDate('10年')).toBe('築10年');
    expect(formatConstructionDate('1995年')).toBe('築1995年');
    expect(formatConstructionDate('2015年9月')).toBe('築2015年9月');
    expect(formatConstructionDate('昭和50年10月')).toBe('築昭和50年10月');
  });

  it('すでに「築」で始まる値には重ねない', () => {
    expect(formatConstructionDate('築58年')).toBe('築58年');
    expect(formatConstructionDate('築30年')).toBe('築30年');
    expect(formatConstructionDate('築1995年')).toBe('築1995年');
  });
});

describe('formatPropertyPrice', () => {
  it('価格は円から万円にする', () => {
    expect(formatPropertyPrice(property({ price: 58_000_000 }), false)).toEqual({ amount: '5,800', unit: '万円' });
  });

  it('賃料は円/月のまま出す', () => {
    expect(formatPropertyPrice(property({ rent: 72_000 }), false)).toEqual({ amount: '72,000', unit: '円/月' });
  });

  it('成約済みは金額を出さない', () => {
    expect(formatPropertyPrice(property({ price: 58_000_000 }), true)).toEqual({ amount: '-', unit: '万円' });
  });

  it('価格も賃料も無ければ応談', () => {
    expect(formatPropertyPrice(property({}), false)).toEqual({ amount: '応談', unit: '' });
  });
});

describe('getGalleryImages', () => {
  const image = (name: string) => ({ url: `https://images.microcms-assets.io/a/${name}.jpg` });
  const names = (p: Partial<Property>) => getGalleryImages(property(p)).map((i) => i.url.replace(/^.*\/(.+)\.jpg$/, '$1'));

  it('メイン画像を先頭に、物件画像を登録順に並べる', () => {
    expect(names({ mainImage: image('main'), images: [image('a'), image('b')] })).toEqual(['main', 'a', 'b']);
  });

  it('メイン画像 1 枚 + 物件画像 5 枚までにする（10 枚登録されていても 6 枚目以降は出さない）', () => {
    const images = Array.from({ length: 10 }, (_, i) => image(`g${i + 1}`));
    expect(names({ mainImage: image('main'), images })).toEqual(['main', 'g1', 'g2', 'g3', 'g4', 'g5']);
    expect(GALLERY_MAX_IMAGES).toBe(6);
  });

  it('メイン画像や物件画像が未設定でも動く', () => {
    expect(names({})).toEqual([]);
    expect(names({ images: [image('a')] })).toEqual(['a']);
    expect(names({ mainImage: image('main') })).toEqual(['main']);
  });
});

describe('propertyMetaDescription', () => {
  const base: Partial<Property> = {
    category: 'property',
    type: 'sell',
    label: '中古住宅',
    location: '三島市旭ヶ丘27-11',
    layout: '4LDK',
    price: 38_000_000,
    nearestStation: '三島駅 バス10分',
    regions: [{ id: 'r1', name: '旭ヶ丘' }] as Property['regions'],
    description: '<h5>この家との出会い</h5><p>山田小学校から徒歩2分。</p>',
  };

  it('所在地の種別・間取り・価格・最寄り駅のあとに、本文の冒頭を続ける', () => {
    expect(propertyMetaDescription(property({ ...base, status: 'available' }))).toBe(
      '三島市旭ヶ丘27-11の中古住宅・4LDK・3,800万円・三島駅 バス10分。この家との出会い 山田小学校から徒歩2分。',
    );
  });

  it('商談中は、案内中と同じ（価格も出す）', () => {
    expect(propertyMetaDescription(property({ ...base, status: 'negotiating' }))).toContain('3,800万円');
  });

  it('成約済みは、ページで隠している所在地と価格を入れない（地域名と「成約済み」にする）', () => {
    const out = propertyMetaDescription(property({ ...base, status: 'sold' }));
    expect(out.startsWith('旭ヶ丘の中古住宅（成約済み）・4LDK・三島駅 バス10分。')).toBe(true);
    expect(out).not.toContain('27-11');
    expect(out).not.toContain('3,800');
  });

  it('賃貸は賃料を出す', () => {
    expect(propertyMetaDescription(property({ ...base, type: 'rent', label: '賃貸物件', price: undefined, rent: 65_000, status: 'available' }))).toContain('65,000円/月');
  });
});

describe('propertyLocationLabel', () => {
  const region = [{ name: '三島市' }] as Property['regions'];

  it('地域名を出す。地域が未設定の案内中・商談中は所在地を出す', () => {
    expect(propertyLocationLabel(property({ status: 'available', regions: region, location: '静岡県三島市加茂18-7' }))).toBe('三島市');
    expect(propertyLocationLabel(property({ status: 'available', regions: [], location: '静岡県三島市加茂18-7' }))).toBe('静岡県三島市加茂18-7');
    expect(propertyLocationLabel(property({ status: 'negotiating', location: '静岡県三島市加茂18-7' }))).toBe('静岡県三島市加茂18-7');
  });

  it('成約済みは所在地（番地）を出さない。地域があれば地域名だけ、無ければ空', () => {
    expect(propertyLocationLabel(property({ status: 'sold', regions: [], location: '静岡県三島市加茂27-13' }))).toBe('');
    expect(propertyLocationLabel(property({ status: 'sold', location: '静岡県三島市加茂川町14番1 615号室' }))).toBe('');
    expect(propertyLocationLabel(property({ status: 'sold', regions: region, location: '静岡県三島市加茂27-13' }))).toBe('三島市');
  });
});

describe('toCardProperty', () => {
  const full = property({
    id: 'abc',
    title: '加茂の家',
    type: 'sell',
    category: 'property',
    status: 'available',
    price: 38_000_000,
    layout: '3LDK',
    landArea: 120,
    nearestStation: '三島駅 徒歩10分',
    constructionDate: '10年',
    location: '静岡県三島市加茂27-13',
    remarks: '社内メモ',
    documentUrl: 'https://coda.io/d/x',
    googleMapUrl: 'https://maps.app.goo.gl/x',
    description: '<p>本文</p>',
  });

  it('カードに出さない項目（所在地・備考・物件資料の URL・本文など）は渡さない', () => {
    const card = toCardProperty(full);
    expect(card).toMatchObject({ id: 'abc', title: '加茂の家', price: 38_000_000, layout: '3LDK', landArea: 120 });
    for (const key of ['location', 'remarks', 'documentUrl', 'googleMapUrl', 'description']) {
      expect(card).not.toHaveProperty(key);
    }
  });

  it('ストーリーは残すが、ストーリーから逆にたどれる物件は渡さない', () => {
    const story = { id: 's1', title: '暮らし', property: full } as Property['story'];
    const card = toCardProperty({ ...full, story });
    expect(card.story).toMatchObject({ id: 's1', title: '暮らし' });
    expect(card.story?.property).toBeUndefined();
    expect(JSON.stringify(card)).not.toContain('加茂27-13');
  });

  it('成約済みは価格・賃料も渡さない（カードの表示は「-」のまま）', () => {
    const card = toCardProperty({ ...full, status: 'sold', rent: 80_000 });
    expect(card).not.toHaveProperty('price');
    expect(card).not.toHaveProperty('rent');
    expect(formatPropertyPrice(card, true)).toEqual({ amount: '-', unit: '万円' });
  });
});

describe('toPickupProperty', () => {
  const images = [{ url: 'https://images.microcms-assets.io/a.jpg', width: 1200, height: 900 }];
  const full = property({
    id: 'abc',
    title: '加茂の家',
    status: 'available',
    price: 38_000_000,
    layout: '3LDK',
    images,
    location: '静岡県三島市加茂27-13',
    remarks: '社内メモ',
    documentUrl: 'https://coda.io/d/x',
    googleMapUrl: 'https://maps.app.goo.gl/x',
    description: '<p>本文</p>',
  });

  it('PICK UP に出す項目（カードの項目と、切り替える写真）は渡す', () => {
    const pickup = toPickupProperty(full);
    expect(pickup).toMatchObject({ id: 'abc', title: '加茂の家', price: 38_000_000, layout: '3LDK' });
    expect(getGalleryImages(pickup)).toEqual(getGalleryImages(full));
  });

  it('物件資料の URL（社内の表の URL）・所在地・備考・本文は渡さない', () => {
    const pickup = toPickupProperty(full);
    for (const key of ['documentUrl', 'location', 'remarks', 'googleMapUrl', 'description']) {
      expect(pickup).not.toHaveProperty(key);
    }
    expect(JSON.stringify(pickup)).not.toContain('coda.io');
  });
});

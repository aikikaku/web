import { MicroCMSImage, Property } from '@/types/microcms';
import { describeWithExcerpt } from '@/lib/pageMetadata';

/** ギャラリーに出す写真の上限（メイン画像 1 枚 + 物件画像 5 枚）。物件詳細と、物件一覧のピックアップで同じにする（高野さんの依頼） */
export const GALLERY_MAX_IMAGES = 6;

/**
 * ギャラリーに出す写真。メイン画像 → 物件画像の順で、上限は GALLERY_MAX_IMAGES 枚。
 * microCMS の「物件画像」は枚数の上限を付けられないので、何枚登録されていても、上限より後の写真は出さない（読み込みもしない）
 */
export function getGalleryImages(property: Pick<Property, 'mainImage' | 'images'>): MicroCMSImage[] {
  return [property.mainImage, ...(property.images ?? [])]
    .filter((image): image is MicroCMSImage => Boolean(image))
    .slice(0, GALLERY_MAX_IMAGES);
}

/** 状態ラベル: 成約済み or 商談中（案内中は非表示）(#35)。PropertyCard/PickupCard共通。 */
export function getPropertyStatus(property: Property) {
  const isSold = property.status === 'sold';
  const isNegotiating = property.status === 'negotiating';
  const label = isSold ? '成約済み' : isNegotiating ? '商談中' : null;
  return { isSold, isNegotiating, label };
}

/** ピルは CMS の label を優先。未設定なら category+type から算出 (#30)。PropertyCard/PickupCard共通。 */
export function getPropertyCategoryLabel(property: Property): string {
  return (
    property.label ||
    (property.category === 'property'
      ? property.type === 'sell'
        ? '中古住宅'
        : '賃貸物件'
      : property.type === 'sell'
        ? '売土地'
        : '貸土地')
  );
}

const formatNumber = (n: number) => n.toLocaleString('ja-JP', { maximumFractionDigits: 4 });

/**
 * 円の金額を、数字と単位に分けた表示にする。CMS の「価格」は円で入力する（38000000 → 3,800 万円）。
 * 1億円以上は「1億2,000 万円」、ちょうどの時は「1 億円」。
 */
export function formatYen(yen: number): { amount: string; unit: string } {
  const oku = Math.floor(yen / 100_000_000);
  const man = (yen - oku * 100_000_000) / 10_000;
  if (oku === 0) return { amount: formatNumber(man), unit: '万円' };
  if (man === 0) return { amount: formatNumber(oku), unit: '億円' };
  return { amount: `${formatNumber(oku)}億${formatNumber(man)}`, unit: '万円' };
}

/** 円の金額を1つの文字列にする（38000000 → 「3,800万円」）。説明文など、数字と単位を分けない所で使う */
export function formatYenText(yen: number): string {
  const { amount, unit } = formatYen(yen);
  return amount + unit;
}

/**
 * 築年数の表示。CMS の値がすでに「築」で始まるときは重ねない（築58年 → 築58年、58年 → 築58年）。
 * 「58年」「1995年」「昭和50年10月」など、先頭が「築」でない値はこれまでどおり「築」を付ける
 */
export function formatConstructionDate(constructionDate: string): string {
  return constructionDate.startsWith('築') ? constructionDate : `築${constructionDate}`;
}

/** 価格/賃料の表示用フォーマット。PropertyCard/PickupCard/物件詳細で共通。価格は円、賃料は円/月で入力されている。 */
export function formatPropertyPrice(property: Property, isSold: boolean) {
  if (isSold) return { amount: '-', unit: '万円' };
  if (property.price) return formatYen(property.price);
  if (property.rent) return { amount: property.rent.toLocaleString('ja-JP'), unit: '円/月' };
  return { amount: '応談', unit: '' };
}

/**
 * 物件ページの説明文（description）。「所在地の種別・間取り・価格・最寄り駅。」のあとに、本文の冒頭を続ける。
 * 成約済みの物件は、ページで隠している所在地と価格を入れない（地域名と「成約済み」だけにする）
 */
export function propertyMetaDescription(property: Property): string {
  const { isSold } = getPropertyStatus(property);
  const label = getPropertyCategoryLabel(property);
  const region = property.regions?.map((r) => r.name).join('・');
  const price = property.price ? formatYenText(property.price) : property.rent ? `${property.rent.toLocaleString('ja-JP')}円/月` : '';
  const place = isSold ? region : property.location || region;
  const facts = [`${place ? `${place}の` : ''}${label}${isSold ? '（成約済み）' : ''}`, property.layout, isSold ? '' : price, property.nearestStation];
  return describeWithExcerpt(`${facts.filter(Boolean).join('・')}。`, property.description);
}

/**
 * 物件ページの写真に重ねる場所のラベル。地域名（三島市 など）を出し、地域が未設定なら所在地を出す。
 * 成約済みの物件は、所在地（番地・部屋番号まで入っている）を出さない。地域が未設定なら何も出さない
 * （物件概要の表・説明文・構造化データで、成約済みの所在地を隠しているのと同じ扱い）
 */
export function propertyLocationLabel(property: Pick<Property, 'regions' | 'location' | 'status'>): string {
  const region = property.regions?.map((r) => r.name).join('・');
  if (region) return region;
  return property.status === 'sold' ? '' : (property.location ?? '');
}

/**
 * 物件カード（CardProperty）に渡す項目だけにする。
 * カードをブラウザ側の部品（カルーセルなど）の中で使うと、渡した物件の中身がページのソースにそのまま載る。
 * 所在地・備考・物件資料の URL など、カードに出さない項目は渡さない。
 * 成約済みの物件は、カードで「-」にしている価格・賃料も渡さない
 */
export function toCardProperty(property: Property): Property {
  const isSold = property.status === 'sold';
  return {
    id: property.id,
    createdAt: property.createdAt,
    updatedAt: property.updatedAt,
    publishedAt: property.publishedAt,
    revisedAt: property.revisedAt,
    title: property.title,
    type: property.type,
    category: property.category,
    label: property.label,
    status: property.status,
    mainImage: property.mainImage,
    layout: property.layout,
    landArea: property.landArea,
    nearestStation: property.nearestStation,
    constructionDate: property.constructionDate,
    regions: property.regions,
    // カードは「ストーリーがあるか」だけを見る。ストーリーから逆にたどれる物件（所在地などを含む）は渡さない
    story: property.story && { ...property.story, property: undefined },
    ...(isSold ? {} : { price: property.price, rent: property.rent }),
  };
}

/**
 * PICK UP のカード（PickupCard。ブラウザ側の部品）に渡す項目だけにする。
 * 物件カードの項目に、切り替えて見せる写真（images）を足したもの。
 * 所在地・備考・物件資料の URL（社内の表の URL）などは、ページのソースに載せない
 */
export function toPickupProperty(property: Property): Property {
  return { ...toCardProperty(property), images: property.images };
}

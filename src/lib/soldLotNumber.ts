import type { Property } from '@/types/microcms';

const DIGIT = '[0-9０-９]';
const HYPHEN = '[-－−‐‑–—ー]';

/**
 * 題名の中の番地。空白か括弧の手前までを 1 つとみなす
 * （12-34 / 12番3南側区画 / 1234 / B-123 / 123番4他5筆 / 123番4、123番5）。
 * 「2丁目」「123.45坪」は、数字の後ろが番地の書き方でないので当たらない
 */
const TITLE_LOT = new RegExp(
  `(?:[A-Za-zＡ-Ｚａ-ｚ]${HYPHEN}?)?${DIGIT}+(?:番|号|他|[、・]|${HYPHEN}${DIGIT}|(?=[\\s（）()]|$))[^\\s（）()]*`,
  'g',
);

/** 「12-34」「12番34」「12番地の34」の 2 つの数字 */
const LOT_PAIR = new RegExp(`(${DIGIT}+)(?:番地?の?|${HYPHEN})(${DIGIT}+)`, 'g');

function hideInTitle(title: string): string {
  return title
    .replace(TITLE_LOT, '')
    .replace(/[（(]\s*[）)]/g, '')
    .replace(/(\s)\s+/g, '$1')
    .trim();
}

/** 半角・全角のどちらの数字にも当たる形にする */
function eitherWidth(digits: string): string {
  return digits.normalize('NFKC').replace(/\d/g, (d) => `[${d}${String.fromCharCode(d.charCodeAt(0) + 0xfee0)}]`);
}

/**
 * 本文（HTML）から番地を外す。本文には「徒歩5-10分」のような数字もあるため、
 * 題名と所在地に入っている、その物件自身の番地だけを外す。写真の URL などタグの中は変えない
 */
function hideInBody(html: string, property: Property): string {
  const pairs = [...`${property.title ?? ''} ${property.location ?? ''}`.matchAll(LOT_PAIR)];
  if (pairs.length === 0) return html;
  const lot = `(?<!${DIGIT})(?:${pairs.map(([, a, b]) => `${eitherWidth(a)}(?:番地?の?|${HYPHEN})${eitherWidth(b)}`).join('|')})(?!${DIGIT})号?`;
  const lots = new RegExp(`${lot}(?:[、・]${lot})*`, 'g');
  return html
    .split(/(<[^>]*>)/)
    .map((part, i) => (i % 2 === 1 ? part : part.replace(lots, '')))
    .join('');
}

/**
 * 成約済みの物件は、題名と本文の番地をサイトに出さない（町名・丁目までにする）。
 * microCMS の入力はそのままで、サイトが読み込んだ時に外す
 */
export function hideSoldLotNumber(property: Property): Property {
  if (property.status !== 'sold') return property;
  return {
    ...property,
    // fields を絞った取得では、題名・本文が無い
    ...(property.title && { title: hideInTitle(property.title) }),
    ...(property.description && { description: hideInBody(property.description, property) }),
  };
}

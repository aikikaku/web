/** 縦長の写真に付ける CSS クラス（globals.css の .rich-content で切り抜き対象から外す） */
export const PORTRAIT_IMAGE_CLASS = 'rich-portrait';

export interface ImageDimensions {
  width?: number;
  height?: number;
}

/**
 * 縦長の写真かどうか（height > width）。
 * 寸法が無い・0・負数・正方形・横長は false で、横長の枠（763:509）に切り抜く。
 */
export function isPortraitImage<T extends ImageDimensions>(
  image: T | undefined | null,
): image is T & { width: number; height: number } {
  return (
    typeof image?.width === 'number' &&
    typeof image.height === 'number' &&
    Number.isFinite(image.width) &&
    Number.isFinite(image.height) &&
    image.width > 0 &&
    image.height > image.width
  );
}

/**
 * 本文 HTML の縦長の写真（img の height 属性が width 属性より大きいもの）に class="rich-portrait" を付ける。
 * microCMS のリッチエディタは、img に元の画像の width・height を付けて返す。
 */
export function markPortraitImages(html: string): string {
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const width = Number(/\swidth="(\d+)"/i.exec(tag)?.[1]);
    const height = Number(/\sheight="(\d+)"/i.exec(tag)?.[1]);
    if (!isPortraitImage({ width, height })) return tag;
    return /\sclass="/i.test(tag)
      ? tag.replace(/\sclass="/i, ` class="${PORTRAIT_IMAGE_CLASS} `)
      : tag.replace(/^<img/i, `<img class="${PORTRAIT_IMAGE_CLASS}"`);
  });
}

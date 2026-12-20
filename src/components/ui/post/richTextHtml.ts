import { imageSizes } from '@/lib/breakpoints';
import { sanitizeCmsHtml } from '@/lib/cmsHtml';
import { isMicrocmsImage, microcmsLoader } from '@/lib/microcms/loader';

/** 吹き出しの話し手。物件の担当者を選んだ時はその人、選んでいない時・ストーリーは「アイ企画」 */
export interface CommentSpeaker {
  name: string;
  /** 丸いアイコンの写真。省略時は globals.css の既定（社内の写真） */
  avatar?: string;
}

const STAFF_AVATARS: Record<string, string> = {
  髙野恒成: '/images/staff-interview/avatar-tsunenari.jpg',
  髙野大地: '/images/staff-interview/avatar-daichi.jpg',
};

/**
 * microCMS の物件の「担当者」から吹き出しの話し手を作る。未設定・知らない名前は「アイ企画」。
 * セレクトフィールドは 1 つしか選べなくても配列で返る（未設定は []）
 */
export function speakerFromStaff(staff: string[] | undefined): CommentSpeaker | undefined {
  const name = staff?.[0];
  return name && STAFF_AVATARS[name] ? { name, avatar: STAFF_AVATARS[name] } : undefined;
}

/**
 * 縦長の写真（img の height 属性が width 属性より大きいもの）に class="rich-portrait" を付ける。
 * 本文の写真は横長の枠に切り抜いて出すが、この目印が付いた写真は切り抜かず縦のまま出す（globals.css）。
 * microCMS のリッチエディタは、img に元の画像の width・height を付けて返す
 */
export function markPortraitImages(html: string): string {
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const width = Number(/\swidth="(\d+)"/i.exec(tag)?.[1]);
    const height = Number(/\sheight="(\d+)"/i.exec(tag)?.[1]);
    if (!width || !height || height <= width) return tag;
    return /\sclass="/i.test(tag) ? tag.replace(/\sclass="/i, ' class="rich-portrait ') : tag.replace(/^<img/i, '<img class="rich-portrait"');
  });
}

/** 本文の写真の srcset の幅（SP 390px × DPR 3 ≒ 1170、PC 1920px の本文 979px × DPR 2 ≒ 1958 まで） */
const RICH_IMAGE_WIDTHS = [640, 960, 1280, 1600, 2048];
/** srcset を読めないブラウザ向けの src の幅 */
const RICH_IMAGE_FALLBACK_WIDTH = 1280;
/** 本文の幅（globals.css の .rich-content。1440px 以上は画面の 51%、PC は 734px、SP は画面幅） */
const RICH_BODY = { wide: 0.51, pc: 734 };
/** PC の縦長の写真の幅（本文の幅に対する割合。globals.css の .rich-portrait。1440px で 441px） */
const PORTRAIT_WIDTH = 0.6;
/** 画像 API で縮める写真の拡張子（GIF・SVG はそのまま） */
const RESIZABLE = /\.(jpe?g|png|webp)$/i;

/**
 * 本文の写真（microCMS の画像 CDN）を、表示する幅に合わせて縮めた画像で読み込ませる。
 * microCMS のリッチエディタは元の画像（1 枚 1MB 前後、3000px 超）の URL をそのまま返すので、
 * 写真の多い記事ではページを開くだけで数十 MB になっていた。
 *   srcset … RICH_IMAGE_WIDTHS のうち元の幅以下と、元の幅（WebP・品質 75。next/image の microcmsLoader と同じ指定）
 *   sizes  … 本文の幅（imageSizes。PC は折りたたみを開いた画面などの横長の画面も含む）。PC の縦長の写真（rich-portrait）は本文の幅の 6 割
 *   loading="lazy"・decoding="async" … 画面に近づいてから読み込む
 *   data-raw-src … 画像 API が失敗した時に切り替える元の画像（ImageLoadMarker）
 * URL に ? が付いている写真（エディタで指定済み）と、microCMS 以外の画像は変えない。
 */
export function optimizeRichImages(html: string): string {
  return html.replace(/<img\b[^>]*>/gi, (tag) => {
    const srcMatch = /\ssrc="([^"]+)"/i.exec(tag);
    if (!srcMatch) return tag;
    const src = srcMatch[1];
    if (!isMicrocmsImage(src) || src.includes('?') || !RESIZABLE.test(src)) return tag;
    const width = Number(/\swidth="(\d+)"/i.exec(tag)?.[1]) || 0;
    // 元の幅以下の幅だけにし、元の幅が候補の間にある時は元の幅も足す（1172px の写真を 960px で止めない）
    const fits = RICH_IMAGE_WIDTHS.filter((w) => !width || w <= width);
    const largest = RICH_IMAGE_WIDTHS[RICH_IMAGE_WIDTHS.length - 1];
    const widths = width && width < largest && width > (fits.at(-1) ?? 0) ? [...fits, width] : fits;
    const at = (w: number) => microcmsLoader({ src, width: w, quality: 75 }).replace(/&/g, '&amp;');
    const fallback = widths.filter((w) => w <= RICH_IMAGE_FALLBACK_WIDTH).at(-1) ?? widths[0];
    const portrait = /\sclass="[^"]*\brich-portrait\b/i.test(tag);
    const scale = portrait ? PORTRAIT_WIDTH : 1;
    const sizes = imageSizes({ wide: `${Math.round(RICH_BODY.wide * scale * 1000) / 10}vw`, pc: `${Math.round(RICH_BODY.pc * scale)}px`, sp: '100vw' });
    const extra = [
      `srcset="${widths.map((w) => `${at(w)} ${w}w`).join(', ')}"`,
      `sizes="${sizes}"`,
      /\sloading=/i.test(tag) ? '' : 'loading="lazy"',
      /\sdecoding=/i.test(tag) ? '' : 'decoding="async"',
      `data-raw-src="${src}"`,
    ].filter(Boolean);
    const withoutSrcset = tag.replace(/\s(srcset|sizes)="[^"]*"/gi, '');
    return withoutSrcset.replace(srcMatch[0], ` src="${at(fallback)}" ${extra.join(' ')}`);
  });
}

/** Spotify の埋め込みで受け付ける種類。曲・エピソード・番組はコンパクト、それ以外は一覧付き */
const SPOTIFY_EMBED_HEIGHT: Record<string, number> = {
  track: 152,
  episode: 152,
  show: 152,
  album: 352,
  playlist: 352,
  artist: 352,
};

/**
 * 段落ひとつが Spotify のリンクだけのとき、公式の埋め込みプレーヤーに置き換える。
 * microCMS は保存時に iframe を消すので、本文には open.spotify.com のリンクだけが残る。
 * 文の途中にあるリンクはリンクのまま残す。
 * iframe の src は https://open.spotify.com/embed/<種類>/<id> だけを、検証した種類と id から組み立てる。
 */
function embedStandaloneSpotify(html: string): string {
  return html.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (paragraph, inner: string) => {
    const target = spotifyTargetFromParagraph(inner);
    if (!target) return paragraph;
    const height = SPOTIFY_EMBED_HEIGHT[target.type];
    return `<div class="rich-spotify"><iframe style="border-radius:12px" src="https://open.spotify.com/embed/${target.type}/${target.id}" width="100%" height="${height}" frameborder="0" allowfullscreen="" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Spotify"></iframe></div>`;
  });
}

/** 段落の中身が Spotify のリンクひとつ（またはその URL だけ）なら、種類と id を返す */
function spotifyTargetFromParagraph(inner: string): { type: string; id: string } | undefined {
  const trimmed = inner.replace(/&nbsp;/gi, ' ').trim();
  if (!trimmed) return;

  // 段落全体が <a> ひとつ。中にもう一つリンクがある場合は文の一部なので置き換えない
  const anchor = /^<a\b([^>]*)>([\s\S]*)<\/a>$/i.exec(trimmed);
  if (anchor) {
    const [, attrs, body] = anchor;
    if (/<\/?a\b/i.test(body)) return;
    const href = /\bhref\s*=\s*"([^"]*)"/i.exec(attrs)?.[1] ?? /\bhref\s*=\s*'([^']*)'/i.exec(attrs)?.[1];
    return href ? spotifyTarget(decodeHtmlAttr(href)) : undefined;
  }

  if (/<[^>]+>/.test(trimmed)) return;
  return spotifyTarget(decodeHtmlAttr(trimmed));
}

function decodeHtmlAttr(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

/**
 * open.spotify.com の曲・アルバム・プレイリスト・エピソード・番組・アーティストの URL から種類と id を取り出す。
 * それ以外（別ホスト、検索、ユーザーページ、変な id）は undefined。
 */
function spotifyTarget(href: string): { type: string; id: string } | undefined {
  let url: URL;
  try {
    url = new URL(href.trim());
  } catch {
    return;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  if (url.username || url.password || url.port) return;
  if (url.hostname !== 'open.spotify.com') return;

  const match = url.pathname.match(
    /^\/(?:intl-[a-z]{2}(?:-[a-zA-Z]{2})?\/)?(?:embed\/)?(track|album|playlist|episode|show|artist)\/([0-9A-Za-z]{22})\/?$/i,
  );
  if (!match) return;
  return { type: match[1].toLowerCase(), id: match[2] };
}

/**
 * microCMS richEditorV2 の HTML を、サイトのデザインに合わせて組み替える。
 * はじめに無害化し（sanitizeCmsHtml。スクリプトやイベント属性などを外す）、そのあとで下の組み替えをする。
 *   h5         → 目次のラベル（<p class="rich-label" id="toc-{index}">。見出しの上に置く小さな区分名で、見出しではない）
 *   h3         → 見出し（<h2>。ページのタイトルが h1 なので、本文の見出しはその次の段階にする）
 *   blockquote → コメント吹き出し（アバター付き。話し手は speaker、未指定なら「アイ企画」）
 *   img        → keepPortrait を指定した時だけ、縦長の写真に目印を付ける（markPortraitImages）
 *   p          → 中身が Spotify のリンクだけの段落は、公式の埋め込みプレーヤーにする
 *   img        → microCMS の写真は、表示する幅に合わせて縮めた画像で、画面に近づいてから読み込む（optimizeRichImages）
 */
export function toRichTextHtml(content: string, speaker?: CommentSpeaker, { keepPortrait = false }: { keepPortrait?: boolean } = {}): string {
  // h5 は目次のラベル。toc 用の id を付け（既存の id は置き換える）、見出しではない <p class="rich-label"> にする。
  // h3 は本文の見出しなので <h2> にする（h1 の次が h5・h3 だと、見出しの段階が飛ぶ）。見た目は globals.css で同じにしている
  // 組み替えの前に無害化する。あとで足す class・style・Spotify の iframe はこちらで組み立てたものなので、消さずに残る
  content = sanitizeCmsHtml(content);
  let h5Index = 0;
  const withToc = optimizeRichImages(keepPortrait ? markPortraitImages(content) : content)
    .replace(/<h5([^>]*)>/gi, (_, attrs) => {
      const rest = (attrs as string).replace(/\s*id="[^"]*"/gi, '').replace(/\s*class="[^"]*"/gi, '');
      return `<p class="rich-label"${rest} id="toc-${h5Index++}">`;
    })
    .replace(/<\/h5>/gi, '</p>')
    .replace(/<(\/?)h3(?=[\s>])/gi, '<$1h2');

  const withComments = withToc.replace(
    /<blockquote>([\s\S]*?)<\/blockquote>/gi,
    (_, inner) => `
      <div class="rich-comment">
        <div class="rich-comment-avatar">
          <div class="rich-comment-avatar-circle"${speaker?.avatar ? ` style="background-image:url('${speaker.avatar}')"` : ''}></div>
          <span class="rich-comment-avatar-name">${speaker?.name ?? 'アイ企画'}</span>
        </div>
        <div class="rich-comment-bubble">${inner}</div>
      </div>`
  );

  return embedStandaloneSpotify(withComments);
}

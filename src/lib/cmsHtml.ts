import sanitize from 'sanitize-html';

/** YouTube などの埋め込みで、iframe の読み込み先として認めるホスト。ほかのサービスを埋め込む時はここに足す */
const IFRAME_HOSTS = ['www.youtube.com', 'www.youtube-nocookie.com', 'open.spotify.com'];

/** 見出しの id は、microCMS のリッチエディタが付ける形（h + 16 進数 10 桁）だけ残す。ページ側の id（toc-0 など）と重ならないようにする */
const HEADING_ID = /^h[0-9a-f]{10}$/;

const LENGTH = /^-?\d+(\.\d+)?(px|em|rem|%)?$/;
const COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\)|[a-z]+)$/i;
const TEXT_ALIGN = { 'text-align': [/^(left|right|center|justify)$/] };

function keepHeadingId(tagName: string, attribs: sanitize.Attributes): sanitize.Tag {
  const { id, ...rest } = attribs;
  return { tagName, attribs: id && HEADING_ID.test(id) ? { ...rest, id } : rest };
}

/** 別のタブで開くリンクには、開いた先から元のページを操作できないようにする指定を必ず付ける */
function safeLink(tagName: string, attribs: sanitize.Attributes): sanitize.Tag {
  if (!attribs.target) return { tagName, attribs };
  return { tagName, attribs: { ...attribs, target: '_blank', rel: 'noopener noreferrer' } };
}

const OPTIONS: sanitize.IOptions = {
  // microCMS のリッチエディタが出すタグ。ここに無いタグは外し、中の文字だけ残す（script・style は中身ごと消す）
  allowedTags: [
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'blockquote',
    'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'u', 's', 'del', 'sub', 'sup', 'code', 'pre', 'span', 'div',
    'a', 'figure', 'figcaption', 'img', 'iframe',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'colgroup', 'col',
  ],
  // 属性も、表示に使うものだけ。on〜 のイベント属性と class は残さない（class はサイトの CSS を借りて表示を崩せるため）
  allowedAttributes: {
    h1: ['id', 'style'], h2: ['id', 'style'], h3: ['id', 'style'], h4: ['id', 'style'], h5: ['id', 'style'], h6: ['id', 'style'],
    p: ['style'],
    span: ['style'],
    div: ['style'],
    a: ['href', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    iframe: ['src', 'style', 'width', 'height', 'title', 'allow', 'allowfullscreen', 'scrolling', 'referrerpolicy', 'frameborder', 'loading'],
    ol: ['start', 'type'],
    th: ['colspan', 'rowspan', 'scope'],
    td: ['colspan', 'rowspan'],
    col: ['span'],
  },
  // コードブロックの言語名（language-js など）だけは class を残す
  allowedClasses: { code: ['language-*'] },
  // style は、文字揃え・文字色と、埋め込み動画を 16:9 に保つための指定だけ
  allowedStyles: {
    h1: TEXT_ALIGN, h2: TEXT_ALIGN, h3: TEXT_ALIGN, h4: TEXT_ALIGN, h5: TEXT_ALIGN, h6: TEXT_ALIGN,
    p: TEXT_ALIGN,
    span: { color: [COLOR], 'background-color': [COLOR] },
    div: {
      position: [/^relative$/],
      left: [LENGTH],
      width: [LENGTH],
      height: [LENGTH],
      'padding-bottom': [LENGTH],
    },
    iframe: {
      position: [/^absolute$/],
      top: [LENGTH],
      left: [LENGTH],
      width: [LENGTH],
      height: [LENGTH],
      border: [/^(0|none)$/],
    },
  },
  // リンク先は http(s)・メール・電話だけ（javascript: などは消える）。写真と埋め込みは https だけ
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['https'], iframe: ['https'] },
  allowProtocolRelative: false,
  allowedIframeHostnames: IFRAME_HOSTS,
  allowIframeRelativeUrls: false,
  transformTags: {
    h1: keepHeadingId, h2: keepHeadingId, h3: keepHeadingId, h4: keepHeadingId, h5: keepHeadingId, h6: keepHeadingId,
    a: safeLink,
  },
  // 読み込み先を認めなかった埋め込み・写真は、空の枠を残さずタグごと消す
  exclusiveFilter: (frame) => (frame.tag === 'iframe' || frame.tag === 'img') && !frame.attribs.src,
};

/**
 * microCMS のリッチエディタの HTML を、画面に出しても安全な形にする（無害化）。
 * 本文はそのまま HTML として画面に入れるので、microCMS のアカウントが乗っ取られた時や、
 * よそから HTML を貼り付けた時に、スクリプトや見えない埋め込みが訪問者の画面で動かないようにする。
 * リッチエディタが出すタグ・属性は残すので、いまの記事の表示は変わらない。
 * サーバー側で使う（ライブラリが大きいので、ブラウザに送る部品からは読み込まない）
 */
export function sanitizeCmsHtml(html: string): string {
  return sanitize(html, OPTIONS);
}

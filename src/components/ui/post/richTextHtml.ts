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

/**
 * microCMS richEditorV2 の HTML を、サイトのデザインに合わせて組み替える。
 *   h5         → 目次のラベル（<p class="rich-label" id="toc-{index}">。見出しの上に置く小さな区分名で、見出しではない）
 *   h3         → 見出し（<h2>。ページのタイトルが h1 なので、本文の見出しはその次の段階にする）
 *   blockquote → コメント吹き出し（アバター付き。話し手は speaker、未指定なら「アイ企画」）
 *   img        → keepPortrait を指定した時だけ、縦長の写真に目印を付ける（markPortraitImages）
 */
export function toRichTextHtml(content: string, speaker?: CommentSpeaker, { keepPortrait = false }: { keepPortrait?: boolean } = {}): string {
  // h5 は目次のラベル。toc 用の id を付け（既存の id は置き換える）、見出しではない <p class="rich-label"> にする。
  // h3 は本文の見出しなので <h2> にする（h1 の次が h5・h3 だと、見出しの段階が飛ぶ）。見た目は globals.css で同じにしている
  let h5Index = 0;
  const withToc = (keepPortrait ? markPortraitImages(content) : content)
    .replace(/<h5([^>]*)>/gi, (_, attrs) => {
      const rest = (attrs as string).replace(/\s*id="[^"]*"/gi, '').replace(/\s*class="[^"]*"/gi, '');
      return `<p class="rich-label"${rest} id="toc-${h5Index++}">`;
    })
    .replace(/<\/h5>/gi, '</p>')
    .replace(/<(\/?)h3(?=[\s>])/gi, '<$1h2');

  return withToc.replace(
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
}

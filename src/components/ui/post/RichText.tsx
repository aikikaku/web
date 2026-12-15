import { toRichTextHtml, type CommentSpeaker } from './richTextHtml';

export { speakerFromStaff } from './richTextHtml';

interface RichTextProps {
  content: string;
  speaker?: CommentSpeaker;
  /** 縦長の写真を横長に切り抜かず、縦のまま出す（物件と暮らしを知るの本文で使う） */
  keepPortrait?: boolean;
}

/**
 * microCMS richEditorV2 の HTML を表示するコンポーネント。
 *
 * 対応するデザインパターン:
 *   h5         → セクションカテゴリ（目次ラベル）— id="toc-{index}" が自動付与
 *   h3         → セクション見出し
 *   p          → 本文（段落が Spotify のリンクだけなら、公式の埋め込みプレーヤー）
 *   img        → 画像（角丸・横幅100%。横長の枠に切り抜く。keepPortrait の時、縦長の写真は切り抜かない）
 *   p > em     → 画像キャプション（イタリックで入力）
 *   blockquote → コメント吹き出し（アバター付き。話し手は speaker、未指定なら「アイ企画」）
 *   hr         → セクション区切り
 */
export default function RichText({ content, speaker, keepPortrait }: RichTextProps) {
  const processed = toRichTextHtml(content, speaker, { keepPortrait });

  return (
    <div
      className="rich-content"
      dangerouslySetInnerHTML={{ __html: processed }}
    />
  );
}

/**
 * リッチテキスト HTML から h5 見出しを抽出して目次データを生成する。
 */
export function extractTocFromHtml(html: string): string[] {
  const matches = html.matchAll(/<h5[^>]*>(.*?)<\/h5>/gi);
  return Array.from(matches, (m) => m[1].replace(/<[^>]*>/g, ''));
}

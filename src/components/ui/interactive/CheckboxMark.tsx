interface Props {
  checked: boolean;
  className?: string;
}

/**
 * チェックボックスの見た目（18px・角丸 3px）。Figma Dropdown 4211:26267 の選択肢と同じ。
 * プルダウン（Dropdown）とお問い合わせフォームで共通に使う（デザインレビュー juwm_7OoC75A）。
 *
 * 見た目だけの部品。操作は親（button や、隠した input を持つ label）が受ける。
 * 親に `group` を付けると、未選択の枠がホバーで濃くなる。
 */
export default function CheckboxMark({ checked, className = '' }: Props) {
  return (
    <span
      aria-hidden
      className={`size-[1.125rem] shrink-0 inline-flex items-center justify-center rounded-[0.1875rem] border transition-colors ${
        checked ? 'bg-dark-green border-dark-green' : 'bg-transparent border-dark-green/40 group-hover:border-dark-green'
      } ${className}`}
    >
      {checked && (
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M2.5 6L5 8.5L9.5 3.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

/**
 * SP と PC のレイアウトを切り替える条件（Tailwind の tablet: / max-tablet: と同じ）。
 * 幅 993px 以上、または横長の画面で幅 768px 以上・高さ 500px 以上（折りたたみを開いた画面など）を PC にする。
 * スマホの横向き（高さ 500px 未満）は SP のまま。理由は postcss/pc-breakpoint.cjs。
 * CSS は postcss/pc-breakpoint.cjs が書き換える。JS（matchMedia）と img の sizes はここの値を使う。
 */
export const PC_QUERIES = ['(min-width: 993px)', '(orientation: landscape) and (min-width: 768px) and (min-height: 500px)'] as const;
export const PC_MEDIA = PC_QUERIES.join(', ');
export const SP_MEDIA = '(orientation: portrait) and (max-width: 992.98px), (max-width: 767.98px), (max-width: 992.98px) and (max-height: 499.98px)';

/**
 * next/image の sizes を作る。
 *   wide … 1440px 以上（省略時は pc と同じ）
 *   pc   … PC のレイアウト（993〜1439px と、横長の 768〜992px で高さ 500px 以上）。1440px のデザインの大きさで書く
 *   sp   … SP のレイアウト
 * PC だけで出す写真は sp に '0px'、SP だけで出す写真は pc に '0px' を渡し、表示しない側で大きな画像を読ませない。
 */
export function imageSizes({ wide, pc, sp }: { wide?: string; pc: string; sp: string }): string {
  return [...(wide ? [`(min-width: 1440px) ${wide}`] : []), ...PC_QUERIES.map((query) => `${query} ${pc}`), sp].join(', ');
}

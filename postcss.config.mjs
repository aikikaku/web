import path from 'node:path';

// rem で書いた寸法のうち、文字以外をレイアウト用の単位（--u）に書き換える。説明は postcss/layout-unit.cjs。
// Turbopack はプラグインを名前（文字列）で読み込み、相対パスは解決できないので、絶対パスで渡す
const layoutUnit = path.join(process.cwd(), 'postcss/layout-unit.cjs');
// tablet:（993px 以上）に、横長の画面の 768px 以上を足す。説明は postcss/pc-breakpoint.cjs
const pcBreakpoint = path.join(process.cwd(), 'postcss/pc-breakpoint.cjs');

/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    tailwindcss: {},
    [layoutUnit]: {},
    [pcBreakpoint]: {},
  },
};

export default config;

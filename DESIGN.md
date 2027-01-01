# アイ企画 デザイン仕様書（aikikaku.net / docs.aikikaku.net）

作成日: 2026-12-25（日本時間）
更新日: 2026-12-25（日本時間）— 見出しフォントを「筑紫Aオールド明朝 R」（Fontworks / FONTPLUS）へ切り替える新仕様を反映
参照元: GitHub `aikikaku/web`（www.aikikaku.net）と `aikikaku/property-docs`（docs.aikikaku.net）の既定ブランチのコード
方針: この資料の数値・色・フォントは、原則として上記リポジトリのコードに書かれている値を載せています。**見出しフォントは、2026-12-25 に決めた新仕様（筑紫Aオールド明朝 R、フォールバックは Shippori Mincho）** を記載しています。`aikikaku/web` では、本 PR（#217）でこの切り替えをコードに反映しています。この PR がマージされるまでは、既定ブランチのコードは見出しに Shippori Mincho を直接指定しています。`docs.aikikaku.net`（`aikikaku/property-docs`）への反映は別途です。Tailwind CSS の標準クラス（例: `rounded-2xl`）の実際の値は、Tailwind CSS 3.4 の標準定義で確認しました。

---

## 0. 用語の説明

| 用語 | 意味 |
| --- | --- |
| デザイントークン | 色・文字サイズ・余白などに付けた「名前付きの設定値」。例: `dark-green` = `#2a363b` |
| HEX | `#2a363b` のような色の書き方 |
| rem / px | 大きさの単位。このサイトでは 1rem = 16px が基準 |
| 行間（line-height） | 文字の行と行の間隔。1.5 なら文字サイズの 1.5 倍 |
| 字間（letter-spacing） | 文字と文字の間隔。0.04em なら文字サイズの 4% |
| 角丸（border-radius） | 四角の角の丸み |
| 影（box-shadow） | 要素の下に落ちる影 |
| ブレークポイント | 画面幅によってレイアウトを切り替える境目 |
| SP / PC | スマートフォン向けレイアウト / パソコン向けレイアウト |
| ウェイト | 文字の太さ。400 = 標準、500 = 中太、700 = 太字 |

---

## 1. 概要・対象サイトと役割の違い

| | aikikaku.net（コーポレートサイト） | docs.aikikaku.net（物件資料サイト） |
| --- | --- | --- |
| リポジトリ | `aikikaku/web` | `aikikaku/property-docs` |
| 役割 | 会社の顔。物件紹介、暮らしのストーリー、お客様の声、会社案内、お問い合わせ | 物件 1 件ごとの資料ページ。仕様・図面・諸費用・ローンなどを読み、印刷・PDF 保存できる |
| スタイル基盤 | Tailwind CSS `^3.4.1`（v3 系）+ `tailwind.config.ts` + `src/app/globals.css` | 同じ。Tailwind CSS `^3.4.1` |
| デザインの出どころ | Figma「アイ企画 Dev」（fileKey `rAdZUPq1BgzHVRP7QOhXC8`）。対応表は `docs/design/figma-design-system.md` | Figma「Property Page Format」（部品名が `ppf/` で始まる）。色・フォントなどは本サイトから写している |
| 部品カタログ | Storybook あり（`.storybook/`） | Storybook なし |
| 印刷 | 印刷用の指定なし | A4 縦の印刷・PDF 保存に対応 |

**関係**: property-docs の `tailwind.config.ts` には「本サイト（ai-kikaku）の tailwind.config.ts と同じトークン。見た目の言語をそろえるため、色・フォント・文字サイズ・ブレークポイントは本サイトの値をそのまま写している（変えるときは両方）」と書かれています。つまり **2 サイトは同じブランドの見た目を共有**し、物件資料サイトはそこに「資料を読む・印刷する」ための部品と色を足しています。

---

## 2. アイ企画 共通ブランド基盤

### 2.1 共通カラー

両サイトの `tailwind.config.ts` に同じ値が定義されています。

| トークン名 | HEX | RGB | 主な用途（コード上の使われ方） |
| --- | --- | --- | --- |
| `dark-green` | `#2a363b` | 42, 54, 59 | 基本の文字色。フッターや紺の面の背景。ボタンの枠線。濃いタグの背景。名前は「ダークグリーン」だが、見た目は濃い青みのグレー（紺） |
| `cream` | `#fcfff7` | 252, 255, 247 | ページ全体の背景色。ヘッダーの背景。カードの背景 |
| `light-green` | `#eff6ec` | 239, 246, 236 | 薄い緑の面（メニュー、セクション背景）。表の項目名の背景。要点タグ |
| `accent-blue` | `#3cb1ff` | 60, 177, 255 | アクセントの青。丸い矢印ボタン、SP の主要ボタン |
| `light-blue` | `#d9e9f4` | 217, 233, 244 | 薄い青。タグ（種別）の背景。丸い矢印ボタンのホバー時の背景 |
| `white` | `#fff` | 255, 255, 255 | 濃い面の上の文字。資料のカード背景 |
| `black` | `#000` | 0, 0, 0 | SP のカード見出し・数値、資料の一部の文字 |

補助的な色（コードに直接書かれているもの）:

| 色 | 値 | 用途 |
| --- | --- | --- |
| オーバーレイ用の暗色 | `#27333b`（rgb 39 51 59）。CSS 変数 `--overlay-dark: 39 51 59` | ヒーローやカード写真に重ねるグラデーション専用。`dark-green` とは別の色（web の `globals.css`） |
| 写真の読み込み中の背景 | `#e8efe5` → `#dce5d9`（明滅） | 写真が表示されるまでの仮の背景（両サイト） |
| 回答ボックスの背景 | `rgba(225, 237, 225, 0.5)` | よくある質問の回答の背景（両サイト） |

### 2.2 共通フォント

| 用途 | フォント | 読み込み方 | ウェイト |
| --- | --- | --- | --- |
| 見出し（`font-mincho`） | **筑紫Aオールド明朝 R**（Fontworks / FONTPLUS 配信） | FONTPLUS のスクリプトで読み込む。CSS の `font-family` には日本語名 `"FOT-筑紫Aオールド明朝 Pr6N R"` を指定 | 400（R = Regular） |
| 見出しのフォールバック | **Shippori Mincho**（しっぽり明朝） | `next/font/google`。CSS 変数 `--font-shippori-mincho`。その次に `serif` | 400 のみ |
| 本文・ボタン・タグ（`font-gothic`） | **Zen Kaku Gothic New**（ゼン角ゴシック New） | `next/font/google`。CSS 変数 `--font-zen-kaku`。フォールバック `sans-serif` | 400 / 500 / 700 |

**見出しの `font-family` 指定（新仕様）**

```css
font-family: "FOT-筑紫Aオールド明朝 Pr6N R", var(--font-shippori-mincho), serif;
```

Tailwind の `tailwind.config.ts` では、`fontFamily.mincho` を次の並びにしています（`gothic` は変更なし）。

```ts
fontFamily: {
  mincho: ['"FOT-筑紫Aオールド明朝 Pr6N R"', 'var(--font-shippori-mincho)', 'serif'],
  gothic: ['var(--font-zen-kaku)', 'sans-serif'],
},
```

優先順は **筑紫Aオールド明朝 R → Shippori Mincho → 端末標準の明朝体（serif）** です。

- **名前の併記禁止**: FONTPLUS の公式仕様により、日本語名（`"FOT-筑紫Aオールド明朝 Pr6N R"`）と英語名（`TsukuAOldMinPr6N-R` など）を同じ `font-family` に併記してはいけません。指定するのは日本語名だけにします。
- **フォールバックが使われる場面**: 読み込み待ちの間、FONTPLUS の障害時、FONTPLUS に登録していないドメインのプレビュー、docs.aikikaku.net の「HTMLで保存」で保存したファイル、無料フォント環境での資料作成時。これらのときは自動で Shippori Mincho で表示され、見た目が崩れません。
- **FONTPLUS の読み込み設定**:
  - Webフォントに切り替わるまでの表示スタイル: システム既定フォントにて表示（標準設定）。読み込み中も文字が消えない
  - Webフォント適用のタイムアウト時間: 3 秒（スクリプト URL の `timeout=3`）
  - 文字詰め: しない。サイト側の CSS の `font-feature-settings: 'palt' 1` を使うため、二重に掛けない
  - 表示位置ズレの自動調整: しない。ボタンの中央揃えや docs の A4 印刷レイアウトがずれるのを防ぐ
- **画面遷移時の再適用**: Next.js App Router ではページ移動で画面の一部だけが書き換わるため、ルート遷移のあとに `window.FONTPLUS?.reload?.(false)` を呼び、あとから表示された文字にも Web フォントを適用します。
- **ドメイン登録**: FONTPLUS は管理画面に登録したドメインにだけフォントを配信します。対象は `aikikaku.net`、`www.aikikaku.net`、`docs.aikikaku.net`（同じ見出しフォントを使う `parking.aikikaku.net` も対象）。プレビューでも確認したい場合は `*.vercel.app` も登録します。
- 両サイトとも `src/app/layout.tsx` で Shippori Mincho と Zen Kaku Gothic New を `next/font/google` で読み込む設定は共通です。切り替え後も Shippori Mincho はフォールバックとして読み込み続けます。
- 本文フォント（Zen Kaku Gothic New）は変更ありません。
- web の Storybook だけは、確認用に Google Fonts の CDN からフォントを読み込んでいます（`.storybook/fonts.css`）。
- 基本設定（`body`）: 文字色 `dark-green`、背景 `cream`、ゴシック体、文字サイズ 16px、行間 2、字間 0。
- 見出し（`h1`〜`h6`）: 明朝体、ウェイト 400、字間 0.04em、`font-feature-settings: 'palt' 1`（日本語の文字詰め）。

### 2.3 共通の文字サイズ

見出しのサイズ段階（`tailwind.config.ts` の `fontSize`）:

| トークン | サイズ | 行間 | 字間 |
| --- | --- | --- | --- |
| `heading-56` | 3.5rem（56px） | 1.5 | 0.04em |
| `heading-48` | 3rem（48px） | 1.5 | 0.04em |
| `heading-32` | 2rem（32px） | 1.5 | 0.04em |
| `heading-24` | 1.5rem（24px） | 1.6 | 0.04em |
| `heading-18` | 1.125rem（18px） | 1.6 | 0.04em |
| `heading-16`（web のみ定義） | 1rem（16px） | 1.6 | 0.04em |

本文などの共通クラス（`globals.css`）:

| クラス | フォント | サイズ | 行間 | 太さ |
| --- | --- | --- | --- | --- |
| `.text-body-l`（web のみ定義） | ゴシック | 18px | 1.8 | 500 |
| `.text-body-m` | ゴシック | 16px | 2.0 | 500 |
| `.text-body-s` | ゴシック | 14px | 1.8 | 500 |
| `.text-caption` | ゴシック | 12px | 1.8 | 500 |
| `.text-category-1` | ゴシック | 24px | 1.6 | 500 |
| `.text-category-2` | ゴシック | 20px | 1.6 | 500 |

### 2.4 共通の画面幅ルール（ブレークポイント）

| 画面幅 | 動き |
| --- | --- |
| 〜992px | SP レイアウト。等倍（基準 16px） |
| 993〜1439px | PC レイアウト。1440px のデザインを画面幅に合わせて全体を縮小（基準文字サイズを `1.1111vw` にする） |
| 1440px〜 | 文字・ボタン・タグ・アイコンは 1440px のときの大きさのまま。レイアウト（幅・余白など）だけ広げ、1920px で止める（`--u: clamp(1rem, 1.1111vw, 1.3333rem)`） |

- PC に切り替わる条件は「幅 993px 以上」、または「横長で幅 768px 以上かつ高さ 500px 以上」（折りたたみスマホを開いた画面など）。スマホの横向き（高さ 500px 未満）は SP のまま。
- Tailwind の画面幅名: `tablet` = 993px、`desktop` = 1440px、`ultrawide` = 1920px（`ultrawide` は web のみ定義）。
- レイアウトは SP と PC の 2 種類だけで、中間のレイアウトは作らない（web の `globals.css` のコメント）。

### 2.5 共通の動き（アニメーション）

| 項目 | 値 |
| --- | --- |
| ホバーなどの切り替え時間 | 標準 400ms（Tailwind の既定 150ms から変更） |
| 切り替えのカーブ | `cubic-bezier(0.16, 1, 0.3, 1)`（`--ease-soft`） |
| 表示時のフェード | 0.9 秒、`--ease-fade: cubic-bezier(0.25, 0.46, 0.45, 0.94)`。位置は動かさず、その場でふわっと出る |
| カード写真のホバー | 枠の中で 1.02 倍にゆっくり拡大（0.8 秒） |
| ホバーの効く端末 | マウス・トラックパッドだけ（`hoverOnlyWhenSupported: true`）。タッチ端末でホバー状態が残らないようにするため |

### 2.6 共通の装飾

- **紙のテクスチャ**: `/images/textures/paper.png` を 450px 四方で敷き詰める。
  - 紺の面（フッターなど）: 不透明度 20%
  - 薄緑の面: 不透明度 50%、合成モード Darken（`paper-texture-light`）
  - 写真の上（SP の一覧カードなど）: 不透明度 40%
- **丸み**: ボタンとタグは完全な丸（ピル型、`rounded-full`）。写真やカードは角丸。
- **アイコン**: アイコンライブラリ（lucide-react など）は使わず、SVG を直接書くか `/figma/` の SVG 画像を使う。基本サイズは 24px。

### 2.7 トーン＆マナー（コードから読み取れる特徴）

- クリーム色の背景に濃紺の文字、明朝の見出し、という落ち着いた組み合わせ。
- 行間が広い（本文 1.8〜2.0）。余白を大きく取り、ゆっくりした動き（400ms〜）で「やわらかく、ゆったり」した印象にしている（`tailwind.config.ts` のコメント「『パキッと』した印象をやわらげる」）。
- 紙のテクスチャで、印刷物のような温かみを出している。
- 役割の違い:
  - **aikikaku.net**: 写真と物語を見せるサイト。ヒーロー写真、ストーリー、お客様の声など。
  - **docs.aikikaku.net**: 1 件の物件の情報を正確に伝える資料。表組み、図面、諸費用、ローン計算が中心で、印刷・PDF を前提にしている。

---

## 3. aikikaku.net（コーポレートサイト）デザイン仕様

### 3.1 カラーの使い分け

| 用途 | 色 |
| --- | --- |
| ページ背景 | `cream` `#fcfff7` |
| 基本文字 | `dark-green` `#2a363b` |
| SP のカード見出し・数値、PC の FAQ 質問文など | `black` `#000` |
| フッター背景 | `dark-green` + 紙テクスチャ 20%、文字は白 |
| フッターの下層リンク | `light-green` `#eff6ec` |
| メニュー（メガメニュー・SP メニュー）背景 | `light-green` + 紙テクスチャ 50% |
| タグ（種別） | 背景 `light-blue`、文字 `dark-green` |
| タグ（商談中・成約済みなどの状態） | 背景 `dark-green`、文字 白 |
| 丸い矢印ボタン | 背景 `accent-blue`、矢印 白。ホバーで背景 `light-blue`、矢印 `accent-blue` |
| 区切り線 | `border-dark-green/20`（`dark-green` の 20%）が基本。SP の FAQ の区切り線は `light-green` |
| 売却済みの写真の暗転 | 一覧カード `bg-dark-green/50`、物件詳細 `bg-black/55` |
| フォームのエラー | 枠 `red-400` `#f87171`、「必須」とエラー文 `red-500` `#ef4444`、送信失敗の枠 `bg-red-50` `#fef2f2` + `border-red-200` `#fecaca` + 文字 `red-600` `#dc2626` |
| サービス案内の背景 | `#d9d9d9`（`ServiceCTA`） |
| 0 件表示の文字 | `text-gray-400` `#9ca3af`（トップページ） |

### 3.2 タイポグラフィ

見出しタグの実際のサイズ（`globals.css`）:

| タグ | SP | PC（tablet 以上） | 行間 |
| --- | --- | --- | --- |
| `h1` | 2.25rem（36px） | 3.5rem（56px） | 1.5 |
| `h2` | 1.875rem（30px） | 3rem（48px） | 1.5 |
| `h3` | 1.5rem（24px） | 2rem（32px） | 1.5 |
| `h4` | 1.25rem（20px） | 1.5rem（24px） | 1.6 |
| `h5` | 1.125rem（18px） | 1.125rem（18px） | 1.6 |
| `h6` | 1rem（16px） | 1rem（16px） | 1.6 |

見出しの組み方（`PageHeading` / `SectionHeading` / `SubHeading1` / `SubHeading2`）:
- 上に小さなゴシックの見出し（英語などのセクション名）、その下に明朝の大見出し。間隔は 8px（`gap-2`）。
- 上の小さい見出しは、PageHeading・SectionHeading・SubHeading1 が Body M（16px）、SubHeading2 が Body S（14px）。

記事本文（リッチテキスト `.rich-content`）:

| 要素 | SP | PC |
| --- | --- | --- |
| 見出し（h2 / h3） | 明朝 24px、行間 1.6、黒、下余白 32px | 明朝 32px、行間 1.5、`dark-green`、下余白 48px |
| 小見出し（h5） | ゴシック 500、14px、行間 1.8 | ゴシック 500、16px、行間 2.0 |
| 本文（p） | ゴシック 500、16px、行間 2.0、黒、下余白 32px | ゴシック 500、18px、行間 1.8、`dark-green`、下余白 48px |
| 写真 | 横幅いっぱい、角丸 16px、縦横比 763:509 で切り抜き | 角丸 24px |
| 縦長の写真 | 切り抜かず横幅いっぱい | 本文の左端にそろえ、幅は本文の 60% |
| 写真のキャプション | 12px、400、左余白 8px、写真との間 4px | 14px、500、左余白 30px、写真との間 12px |
| コメント吹き出し | 背景 `light-green`、角丸 16px、内側 24px、14px、黒。顔写真 44px | 角丸 24px、内側 上下 30/32px・左右 30px、16px、`dark-green`。顔写真 50px |

### 3.3 レイアウト・余白

| 項目 | 値 |
| --- | --- |
| ページの左右余白（`.page-container`） | 最大幅 90rem（1440px）、中央寄せ。SP 左右 16px、PC 左右 75px（`4.6875rem`） |
| セクションの上下余白 | トークン `section` = 80px、`page` = 64px。トップページの各セクションは SP 上下 60px（`3.75rem`）、PC 上下 96px（`6rem`）が中心 |
| ヘッダー | 背景 `cream`、上部に固定（sticky）。PC 左右 45px（`2.8125rem`）、上下 30px。SP 左右・上下 16px。ロゴ幅 SP 176px（`11rem`）/ PC 232px（`14.5rem`） |
| パンくず | PC 左右 45px、SP 左右 16px。文字 SP 12px / PC 14px、行間 1.8 |
| フッター | PC 左右 75px、上下 96px。SP 左右 16px、上 64px、下 32px |
| 物件カードの一覧 | トップページは PC 3 列、横の間隔 30px（`1.875rem`） |

### 3.4 角丸・枠線・影

角丸（Tailwind 3.4 の標準値）:

| クラス | 値 | 主な使用箇所 |
| --- | --- | --- |
| `rounded-full` | 9999px（ピル型） | ボタン、タグ、丸い矢印 |
| `rounded-3xl` | 1.5rem（24px） | PC の記事写真、お客様の声カード、サービス案内カード |
| `rounded-2xl` | 1rem（16px） | SP の物件カード写真、ストーリーカード写真、記事写真（SP） |
| `rounded-xl` | 0.75rem（12px） | 入力欄、SP の FAQ 回答ボックス |
| `rounded-lg` | 0.5rem（8px） | PC の物件カード写真、プルダウンの一覧 |
| `rounded-md` | 0.375rem（6px） | 一部 |
| `rounded-[0.1875rem]` | 3px | チェックボックス（18px 四方） |

枠線: 基本は 1px。ボタンの枠は `dark-green`、区切り線は `dark-green` の 20%。

影:

| 影 | 使用箇所 |
| --- | --- |
| `0 0 8px rgba(0,0,0,0.16)` | プルダウン・セレクトの一覧 |
| `0 0 16px rgba(0,0,0,0.16)` | 写真の上に置くクリームのボタン（お問い合わせバナーなど） |
| `shadow-lg`（Tailwind 標準: `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`） | サービス案内カードのホバー時 |

### 3.5 主要コンポーネント

**ボタン**

| 種類 | 見た目 | サイズ | 状態変化 |
| --- | --- | --- | --- |
| PC プライマリ（`ButtonPrimary`） | 文字 + 丸い矢印。背景なし | 幅 186px（`11.625rem`）、文字 18px、500、字間 `0.00112rem`。丸矢印 48px（小は 44px） | ホバーで文字が 60% の濃さ、丸は `light-blue` に。押すと 95% に縮小。無効は 40%・丸は `dark-green` 20% |
| セカンダリ（アウトライン、`.btn-cta` + `.btn-outline-*`） | `dark-green` の枠線、ピル型、ゴシック 500 | 高さ 44px、左右 24px、文字 16px、アイコンとの間隔 4px。下に 2px の余白を足して文字を中央に見せる | ホバーで `dark-green` の塗り + 白文字。枠線は塗りのときも `dark-green` のまま |
| SP プライマリ（`ButtonPrimarySp`） | `accent-blue` の塗り、白文字、ピル型、アイコンなし | 全幅、高さ 48px、文字 16px | 押すと 60%。無効は `dark-green` 20% |
| SP プライマリ小（`ButtonPrimarySmallSp`） | `accent-blue` の塗り、白文字、本のアイコン付き | 内容幅、左右 24px・上下 12px、文字 16px | 押すと 60% |
| SP セカンダリ小（`ButtonSecondarySmallSp`） | アウトライン + 本のアイコン | 高さ 44px、左右 16px、文字 16px | 押すと塗りに変わる |
| テキストリンク（`Textlink`） | 文字 + 右向き山かっこ（24px） | 文字 14px、500 | ホバーで 60% + 下線 |
| 写真上のボタン | `cream` 95% の塗り、`cream` の枠、影 `0 0 16px rgba(0,0,0,0.16)` | 高さ 48px、ピル型 | ホバーで 70% |

**タグ（`.tag` / `.tag-dark`）**
- ピル型、ゴシック 500、14px、左右 12px、上 6px・下 8px（下を 2px 多くして文字を中央に見せる）。高さの目安 28px。
- `.tag`: 背景 `light-blue`、文字 `dark-green`。`.tag-dark`: 背景 `dark-green`、文字 白。

**物件カード（`CardProperty`）**
- 写真: SP は縦横比 294:220・角丸 16px、PC は高さ 293px（`18.3125rem`）・角丸 8px。
- PC は写真の上に種別タグと地域名。SP は写真の上に重ねて表示（上からの黒いグラデーション `rgba(0,0,0,0.2)` → 透明）。
- 状態ラベル（商談中など）は濃いタグ。PC は写真の右上、SP は写真の上端右。
- 見出し: 明朝、SP 18px / PC 24px。文字色 SP 黒 / PC `dark-green`。
- 価格・間取り: 上下を `dark-green` 20% の線で挟んだ 2 つのマス。ラベル 14px、数値 SP 20px / PC 24px。
- PC のボタン: アウトラインのピル型「物件詳細」。SP は 44px の丸い枠の矢印。

**お客様の声カード（`CardVoice`）**
- 背景 `cream`、角丸 24px、上 48px・下 56px・左右 58px（`3.625rem`）、幅 644px（`40.25rem`）。本文 16px、黒。

**よくある質問（`FaqAccordion`）**
- 行の上下 24px。区切り線は PC `rgba(42,54,59,.2)`、SP `light-green`。
- 回答ボックス: 背景 `rgba(225,237,225,0.5)` + 紙テクスチャ。SP 角丸 12px・左右 29px、PC 角丸 16px・左右 30px、上下 32px。

**定義リスト（`ListItemDef`）**
- 上に `dark-green` 20% の線、上下 24px。
- PC: ラベルと値を横並び（間隔 30px）、ラベル幅 147px（`9.1875rem`）、18px。ラベルは `dark-green`、値は黒。
- SP: ラベルの下に値（間隔 12px）、16px、どちらも `dark-green`。

**フォーム（`ContactForm`）**
- 入力欄: 背景 `cream`、枠 `dark-green` 20%、角丸 12px、左右 20px・上下 16px、文字 16px。入力中の枠は `dark-green`。エラー時は `red-400`。
- ラベル: ゴシック 500、16px。「必須」は `red-500`、「任意」は `dark-green` 50%。
- チェックボックス: 18px、角丸 3px。選択時は `dark-green` の塗り + 白いチェック。
- 送信ボタン: アウトラインのピル型、最小幅 200px（PC では青い塗りボタンを使わない方針）。
- 確認画面の一覧: 上下を `dark-green` 20% の線で区切り、PC はラベル幅 224px（`14rem`）。
- 送信完了: 背景 `light-green`、角丸 24px、内側 SP 32px / PC 64px。

**ヘッダー / フッター**
- ヘッダー: 背景 `cream`。ナビ文字はゴシック 500、16px。表示中以外の項目はホバー時に 40% まで薄くなる。
- フッター: 背景 `dark-green` + 紙テクスチャ、文字は白。ロゴは白版。ナビの見出し SP 18px / PC 16px。SNS アイコン（Instagram / YouTube）は 28px。

---

## 4. docs.aikikaku.net（物件資料サイト）デザイン仕様

### 4.1 カラー

共通の 5 色（`dark-green` / `cream` / `accent-blue` / `light-blue` / `light-green`）に加えて、物件資料だけで使う 2 色があります。

| トークン名 | HEX | 用途（コードのコメント） |
| --- | --- | --- |
| `sub-gray` | `#5b6467` | 補足文字（計算方法など）。諸費用の注記、ローンの「総支払」ラベル |
| `ink` | `#242a2c` | ローン表の数値 |

その他の使い分け:

| 用途 | 色 |
| --- | --- |
| ページ背景・ヘッダー | `cream` |
| 紺の面（金額などのセクション、お問い合わせ欄） | 背景 `dark-green`、文字 白。紙テクスチャあり（お問い合わせ欄） |
| 概要表 | 外枠とマスの隙間が `dark-green`、見出し行は `light-green`、マスは `cream` |
| 表の項目名（左列） | 背景 `light-green`、下線 `dark-green` |
| 種別タグ | 背景 `light-blue` |
| 要点タグ | 背景 `light-green` |
| 商談中・成約済みラベル | 背景 `dark-green`、文字 白 |
| 諸費用・ローンのカード | 背景 白。諸費用は枠 `dark-green` 20%、ローンは枠 `dark-green` |
| ローンの円グラフ | 元金 `#2a363b`、利息 `#eff6ec` |
| FAQ の区切り線 | `rgba(39, 51, 59, 0.1)` |

### 4.2 タイポグラフィ

- フォントは本サイトと同じ（見出し 筑紫Aオールド明朝 R 400、フォールバック Shippori Mincho 400、本文 Zen Kaku Gothic New 400/500/700）。
- 見出しタグに SP 用の縮小指定はなく、`h1`〜`h6` は基本の明朝設定のみ。各部品が見出しサイズのトークンや直接のサイズ指定を使っています。

| 場所 | SP | PC |
| --- | --- | --- |
| 物件名（ヒーローの `h1`） | `heading-32`（32px、行間 1.5） | 同じ |
| 一覧ページの見出し「物件資料」 | 32px、行間 1.5 | `heading-48`（48px） |
| セクション見出し（grid / dark） | 32px、行間 1.5 | `heading-48`（48px） |
| セクション見出し（aside：よくある質問など） | 24px、行間 1.6 | `heading-32`（32px） |
| サブセクション見出し（`SubsectionHeading`） | 24px、行間 1.6 | `heading-32`（32px） |
| ブロック見出し（`BlockHeading`） | `heading-18`（18px、行間 1.6） | 同じ |
| 価格の数値 | 24px、行間 1.6（単位は 16px） | 同じ |
| 概要表の数値 | 20px、行間 1.6 | 24px、行間 1.6 |
| 表の文字 | Body M（16px、行間 2.0） | 同じ |
| 注意書き・補足 | Body S（14px、行間 1.8） | 同じ |

### 4.3 レイアウト・余白

| 項目 | SP | PC |
| --- | --- | --- |
| 物件ページの左右余白 | 20px（`px-5`） | 75px（`4.6875rem`） |
| 一覧ページ | 最大幅 1440px、左右 16px、上 40px・下 64px | 左右 75px、上 64px・下 96px |
| 一覧のカード | 1 列、縦の間隔 60px | 3 列、横 30px・縦 96px |
| ヒーロー（写真 + 要点） | 縦積み、間隔 32px。上 24px・下 48px | 横並び、間隔 58px（`3.625rem`）。上 48px・下 144px |
| 写真ギャラリーの幅 | 全幅 | 704px（`44rem`） |
| メイン写真 | 縦横比 350:263、角丸 24px | 縦横比 646:485、角丸 24px |
| サムネイル | 6 列、正方形、角丸 12px。選んでいない写真は不透明度 15% | 同じ |
| セクション（grid） | 上下 64px。ブロックは 1 列 | 上下 96px。ブロックは 2 列、横の間隔 58px、縦の間隔 64px |
| セクション（aside） | 上下 64px | 上 96px・下 144px。見出しを左、中身を右 792px（`49.5rem`） |
| セクション（dark：紺の面） | 上 64px・下 48px | 上 96px |
| 目次ナビ（sticky） | 高さ 52px、横スクロール | 高さ 64px |
| ヘッダー | ロゴ幅 176px | ロゴ幅 232px、左右 45px |

### 4.4 資料パーツ

**ブロック見出し（`BlockHeading`）**
- 左に幅 4px の縦バー（文字と同じ色）、バーと見出しの間隔 9px（`0.5625rem`）、見出し 18px の明朝。

**概要表（`SummaryGrid`）**
- 角丸 12px、外枠 `dark-green`。マスの間は 1px の隙間で、下の `dark-green` を見せて線にしている。
- 見出し行: 背景 `light-green`、左右 SP 16px / PC 32px、上下 16px、18px の明朝、黒。
- マス: 背景 `cream`、PC 5 列 / SP 2 列。内側 SP 左右 16px・上下 20px、PC 左右 24px。ラベル 14px、数値 SP 20px / PC 24px。

**表（`TableBlock`）**
- 左の項目名: 背景 `light-green`、幅 SP 112px / PC 146px（`9.125rem`）、左余白 SP 12px / PC 16px。
- 右の値: 左余白 16px、右余白 SP 12px / PC 左右 24px。
- 行の上下 8px、PC は最小の高さ 54px（`3.375rem`）。各行の下に `dark-green` の 1px 線。
- `<table>` ではなく行ごとの横並びで組んでいる。

**諸費用（`CostsBlock`）**
- カード: 背景 白、枠 `dark-green` 20%、角丸 16px。PC 3 列、間隔 SP 16px / PC 30px。
- 見出し行: 背景 `light-green`。各行は左右 24px、最小の高さ 54px、下線 `dark-green`。注記は `sub-gray` 14px。
- 合計欄: 背景 白、角丸 16px、PC 幅 850px（`53.125rem`）。1 行目の金額 24px、2 行目以降 18px。

**ローン（`LoanBlock`）**
- カード: 背景 白、枠 `dark-green`、角丸 16px、左右 SP 20px / PC 28px。PC 3 列。
- 月々返済額の表示: 背景 `light-green`、角丸 8px、金額 24px。
- 円グラフ: 直径 218px、線の太さ 24px。
- スライダー: 線の太さ 4px、つまみ 16px、`dark-green`。
- 数値は `ink` `#242a2c`。

**図面・地図**
- 画像（公図など）: 高さ SP 262px（`16.375rem`）/ PC 424px（`26.5rem`）、角丸 8px、枠いっぱいに切り抜き。
- 地図: 同じ高さ、角丸 16px、背景 `light-green`。右下にアウトラインの「Google Map」ボタン（高さ 44px）。
- 資料ファイル（PDF・画像）: 縦横比 296:420（A4 縦に近い比率）、背景 白、枠 `dark-green`、角丸 8px、2 列。

**よくある質問（`FaqBlock`）**
- 区切り線 `rgba(39,51,59,0.1)`、上下 24px。質問はゴシックの Body M、黒。
- 回答: 背景 `rgba(225,237,225,0.5)`、角丸 16px、内側 SP 24px / PC 左右 30px・上下 32px。

**お問い合わせ欄（`DocFooter`）**
- 背景 `dark-green`、文字 白、紙テクスチャ。上下 SP 64px / PC 96px。
- 会社情報は上下 `white` 20% の線で区切った表。PC はラベル幅 112px。

**ボタン類**
- 「印刷・PDF保存」「HTMLで保存」: アウトラインのピル型。高さ SP 36px / PC 44px、左右 SP 16px / PC 24px、文字 SP 14px / PC 16px。印刷時は非表示。
- お問い合わせカード: 背景 `dark-green`、角丸 16px、内側 SP 左右 24px・上下 20px / PC 30px。右に青い丸矢印（48px）。
- 青い丸矢印（`ArrowCircle`）: 48px、背景 `accent-blue`。
- 絞り込みボタン: 「絞り込み」は `dark-green` の塗り、白文字、高さ 56px、幅 200px、角丸 8px。クリアは枠線のみ、幅 63px。

### 4.5 印刷・PDF 仕様

「印刷・PDF保存」ボタンはブラウザの印刷を開き、PDF にする場合はブラウザの「PDF で保存」を使います。紙での見た目は `globals.css` の印刷用指定と、各部品の `print:` 指定で決めています。

| 項目 | 指定 |
| --- | --- |
| 用紙 | `@page { size: A4 portrait; margin: 12mm; }`（A4 縦、余白 12mm） |
| 組み方 | 紙の幅は 993px より狭いので、SP の 1 列組みで出る |
| 文字の大きさ | 基準を 13px に縮小（コメント: 13px ≒ 9.75pt）。レイアウト単位も文字と同じ基準に戻す |
| 背景 | 白（`#fff`） |
| 背景色の印刷 | `print-color-adjust: exact`。表の項目名（薄緑）・タグ・グラフなどの背景色を紙にも出す |
| 紙テクスチャ | 印刷では表示しない |
| セクション余白 | 上 2rem、下 1.5rem に詰める |
| 改ページ | 表の行・`data-print-keep` の要素・図・画像は途中で切らない。見出し（h1〜h4、`data-print-heading`）はページの最後に残さない |
| 紺の面のセクション | 紙では白地・`dark-green` の文字にし、新しいページから始める（`print:break-before-page`） |
| 紺の面上のクリーム色カード | 紙では背景なし・内側余白なし |
| よくある質問 | 閉じている回答も紙には出す |
| ローンスライダー | 操作用なので紙には出さない（値は横に数字で出ている） |
| 印刷しないもの | 目次ナビ、印刷・保存ボタン、お問い合わせへのリンク、地図（埋め込みは紙に出ないため見出しごと非表示）、本サイトと同じフッター（ナビ）、写真の枚数表示、資料の拡大ボタン |
| サムネイル | 紙ではすべて不透明度 100% |

**印刷・PDF のフォント**: ブラウザの印刷・「PDF で保存」は、表示中のページのフォントをそのまま使うため、FONTPLUS が読み込めていれば見出しは **筑紫Aオールド明朝 R** で印刷・PDF 化されます。読み込めていない場合はフォールバックの Shippori Mincho になります。

### 4.6 「HTMLで保存」とフォント

「HTMLで保存」は、開いているページから外部スクリプトを外し、画像やフォントを 1 つの HTML ファイルに埋め込んで、オフラインでも開けるようにする機能です（`src/lib/saveHtml.ts`）。

| 見方 | 見出しフォント |
| --- | --- |
| Web で閲覧 | 筑紫Aオールド明朝 R（読めないときは Shippori Mincho） |
| ブラウザの印刷・PDF 保存 | 筑紫Aオールド明朝 R（読めないときは Shippori Mincho） |
| 「HTMLで保存」したファイル | **Shippori Mincho** |

- FONTPLUS のフォントは、登録したドメイン上での配信が前提で、有料フォントのデータを配布用の HTML ファイルに埋め込むことはライセンス上できません。また保存処理は外部スクリプトを取り除くため、技術的にも保存ファイルでは FONTPLUS を動かせません。
- そのため保存処理では、**FONTPLUS のスタイルとフォントの URL を埋め込み対象から除外** します。CSS の `font-family` にはフォールバックの Shippori Mincho（`var(--font-shippori-mincho)`）が残っているので、保存したファイルは Shippori Mincho の明朝体で、崩れずに保存・表示されます。
- 本文の Zen Kaku Gothic New は、これまでどおり保存ファイルに埋め込まれます。

---

## 5. 今後の資料作りへの適用ガイド

### 5.1 そのまま使える配色

```css
:root {
  /* 共通 */
  --aik-dark-green: #2a363b;  /* 基本文字・濃い面・枠線 */
  --aik-cream:      #fcfff7;  /* 背景 */
  --aik-light-green:#eff6ec;  /* 薄い面・表の項目名 */
  --aik-accent-blue:#3cb1ff;  /* アクセント（丸矢印・SPボタン） */
  --aik-light-blue: #d9e9f4;  /* タグ */
  --aik-white:      #ffffff;
  --aik-black:      #000000;
  --aik-overlay:    #27333b;  /* 写真に重ねる暗色（web） */

  /* 物件資料のみ */
  --aik-sub-gray:   #5b6467;  /* 補足文字 */
  --aik-ink:        #242a2c;  /* ローンの数値 */

  /* 線 */
  --aik-line:       rgba(42, 54, 59, 0.2);  /* dark-green 20% の区切り線 */
}
```

配色の目安:
- 背景は `cream`、文字は `dark-green` を基本にする。
- 強調したい面（表紙、章の区切り、フッター）は `dark-green` に白文字。
- 表の項目名や囲みは `light-green`。
- 分類ラベルは `light-blue`、状態ラベル（商談中など）は `dark-green` に白文字。
- `accent-blue` は丸い矢印やスマホのボタンなど、目立たせたい操作に絞って使う。

### 5.2 フォント

- 見出し: **筑紫Aオールド明朝 R**（Fontworks、Regular / 400）。字間 4%（0.04em）。
- 見出しの代わり: **Shippori Mincho**（Regular / 400）。
- 本文・表・ラベル: **Zen Kaku Gothic New**（Medium / 500 が基本）。変更なし。
- 使い分け:
  - スライド・PDF・印刷物など、**筑紫Aオールド明朝 R が使える環境**（フォントワークス LETS など）では「筑紫Aオールド明朝 R」を使う。
  - **Google スライドや無料フォントだけの環境**、Web のオフライン資料（docs の「HTMLで保存」など）では、代わりに「Shippori Mincho」を使う。
- Shippori Mincho と Zen Kaku Gothic New は Google Fonts で無料で使えるフォントです。筑紫Aオールド明朝は Fontworks の有料フォントで、Web では FONTPLUS から配信します。
- 指定のフォントがどれも手元にない場合の代わり: 見出しは明朝系、本文はゴシック系。

### 5.3 文字サイズの目安（PC のデザイン基準）

| 役割 | フォント | サイズ / 行間 |
| --- | --- | --- |
| 大見出し（ページ） | 明朝 400 | 56px / 1.5 |
| セクション見出し | 明朝 400 | 48px / 1.5 |
| 小見出し | 明朝 400 | 32px / 1.5 |
| 小見出し（小） | 明朝 400 | 24px / 1.6 |
| ブロック見出し | 明朝 400 | 18px / 1.6 |
| 本文（大） | ゴシック 500 | 18px / 1.8 |
| 本文（標準） | ゴシック 500 | 16px / 2.0 |
| 本文（小）・補足 | ゴシック 500 | 14px / 1.8 |
| キャプション | ゴシック 500 | 12px / 1.8 |
| 価格などの数値 | ゴシック 500 | 24px または 20px / 1.6 |

スライドは画面用の px と印刷用の pt が違うため、比率（見出し : 本文 ≒ 48 : 16 = 3 : 1 など）を保って調整してください。

### 5.4 余白・形のルール

- 左右の余白: PC は 75px（1440px 幅のとき）、SP は 16px（物件資料ページの SP は 20px）。
- セクションの上下: PC は 96px 前後、SP は 60〜64px 前後。
- 角丸: ボタン・タグはピル型。写真・カードは 16px か 24px。表の外枠や小さい枠は 8px か 12px。
- 線: 1px、`dark-green` または `dark-green` 20%。
- 影は控えめ。サイトでもプルダウンや写真上のボタンなど一部だけ。
- 紙のテクスチャを使う場合は、紺の面に 20%、薄緑の面に 50%。

### 5.5 用途別の使い分け

| 作りたいもの | 参考にする仕様 |
| --- | --- |
| 会社案内・提案書の表紙、スライド | aikikaku.net の見出しの組み方（小さいゴシックの見出し + 明朝の大見出し）、`cream` 背景、`dark-green` の面 |
| 物件概要書・物件資料の PDF | docs.aikikaku.net の印刷仕様（A4 縦、余白 12mm）、概要表、項目名が薄緑の表、諸費用カード |
| Web ページ・LP | 両サイト共通のトークン、ボタン・タグの形 |
| 図表 | ローンの円グラフと同じく、`dark-green` と `light-green` の 2 色を基本にする |

### 5.6 AI へのデザイン指示の例

スライドや資料を AI に作らせるときに、そのまま貼れる指示です。

```text
デザインは有限会社アイ企画のWebサイト（aikikaku.net）のブランドに合わせてください。
- 背景色: #fcfff7（クリーム色）
- 文字色: #2a363b（濃紺グレー）。強調面は背景 #2a363b に白文字
- 補助色: 薄い緑 #eff6ec（囲み・表の項目名）、薄い青 #d9e9f4（ラベル）、アクセント青 #3cb1ff（控えめに）
- 見出しフォント: 筑紫Aオールド明朝 R（明朝）、太さ 400、字間 4%。使えない環境（Google スライドなど無料フォントのみ）では Shippori Mincho（明朝、太さ 400）で代用
- 本文フォント: Zen Kaku Gothic New（ゴシック）、太さ 500、行間 1.8〜2.0
- 見出しの上に小さなゴシックの見出しを置き、その下に大きな明朝の見出しを置く
- ボタンやラベルは角を完全に丸めたピル型。写真やカードの角丸は 16px または 24px
- 区切り線は 1px の #2a363b か、その 20% の薄い線
- 余白を広く取り、落ち着いた上品な印象にする。派手なグラデーションや強い影は使わない
```

物件資料・PDF 向けの追加指示:

```text
物件資料は docs.aikikaku.net の形式に合わせてください。
- A4 縦、余白 12mm
- 概要は、見出し行が #eff6ec、各マスが #fcfff7、区切りが #2a363b の表にする
- 仕様表は左の項目名を #eff6ec の背景、右の値を白または #fcfff7 にし、各行の下に #2a363b の線を引く
- 各項目の見出しは、左に 4px の縦バーを付けた明朝 18px（筑紫Aオールド明朝 R、使えない環境では Shippori Mincho）
- 補足文字は #5b6467、金額などの数値は #242a2c
- 表の行や画像が途中で改ページされないようにする
```

---

## 付録: 参照した主なファイル

**aikikaku/web**
- `tailwind.config.ts`、`package.json`、`postcss.config.mjs`、`postcss/layout-unit.cjs`、`postcss/pc-breakpoint.cjs`、`src/lib/breakpoints.ts`
- `src/app/globals.css`、`src/app/layout.tsx`、`src/app/page.tsx`、`src/app/contact/ContactForm.tsx`
- `.storybook/fonts.css`、`.storybook/preview.tsx`
- `docs/design/figma-design-system.md`、`docs/design/design-system-catalog-audit.md`、`docs/design/design-audit.md`
- `src/components/ui/heading/*`、`src/components/ui/interactive/*`（ButtonPrimary / ButtonSecondary / ButtonPrimarySp / ButtonPrimarySmallSp / ButtonSecondarySmallSp / Arrow / Tag / Textlink / CheckboxMark / Dropdown / Select）
- `src/components/ui/card/CardProperty.tsx`、`CardStory.tsx`、`CardVoice.tsx`、`ServiceCTA.tsx`、`BannerContact.tsx`、`ContactCtaBanner.tsx`
- `src/components/ui/content/FaqAccordion.tsx`、`ListItemDef.tsx`、`src/components/ui/navigation/Navigation.tsx`、`Breadcrumb.tsx`、`src/components/ui/footer/Footer.tsx`、`src/components/ui/icons/icons.tsx`、`src/components/property/PropertyDetailClient.tsx`

**aikikaku/property-docs**
- `tailwind.config.ts`、`package.json`、`postcss/pc-breakpoint.cjs`、`src/lib/breakpoints.ts`、`README.md`
- `src/app/globals.css`（印刷用指定を含む）、`src/app/layout.tsx`、`src/app/page.tsx`、`src/app/properties/[slug]/page.tsx`
- `src/components/ui/DocHeader.tsx`、`DocFooter.tsx`、`SiteFooter.tsx`、`BlockHeading.tsx`、`SubsectionHeading.tsx`、`PrintButton.tsx`、`SaveHtmlButton.tsx`、`ArrowCircle.tsx`、`NegotiatingLabel.tsx`、`Toggle.tsx`
- `src/components/property/Hero.tsx`、`SummaryGrid.tsx`、`PropertySection.tsx`、`SectionNav.tsx`、`PhotoGallery.tsx`、`ListingCard.tsx`、`DocViewer.tsx`
- `src/components/property/blocks/*`（TableBlock / CostsBlock / LoanBlock / FaqBlock / ImageBlock / MapBlock / DocsBlock / TextBlock / NoteBlock）
- `src/components/filter/FilterButtons.tsx`

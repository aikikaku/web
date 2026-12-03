/** 本番の正規 URL（末尾スラッシュなし）。プレビュー等で変えたいときだけ NEXT_PUBLIC_SITE_URL で上書きする */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.aikikaku.net').replace(/\/$/, '');

export const NAKABITO_URL = 'https://nakabito.org';
/** 駐車場マップ（月極駐車場の空き状況と申し込み）。別サイト */
export const PARKING_URL = 'https://parking.aikikaku.net';
/** ブログ（今は別サイト）。「三島を知る」にまとめるまでは、ここへ案内する */
export const BLOG_URL = 'https://izuip.com/blog/';
export const INSTAGRAM_URL ='https://www.instagram.com/ai_kikaku_/';
export const YOUTUBE_URL = 'https://www.youtube.com/@nakabito';

/**
 * 会社の基本情報（会社概要ページ /about に出している内容と同じ）。検索エンジン向けの構造化データと llms.txt で使う。
 * 変える時は、/about の表示も合わせて変える
 */
export const COMPANY = {
  name: '有限会社アイ企画',
  region: '静岡県',
  locality: '三島市',
  street: '加茂18番地の7',
  tel: '055-976-5300',
  fax: '055-976-5301',
  /** 営業時間: 月曜日〜土曜日 9:00〜19:00。日曜日・祝日は休み */
  opens: '09:00',
  closes: '19:00',
  openDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  business: '土地・中古住宅・店舗の売買媒介及び賃貸物件の管理・媒介',
  license: '宅地建物取引業免許 静岡県知事（10）第6124号',
  /** 事務所の位置（Google マップの「三島不動産のアイ企画」の座標） */
  position: { lat: 35.1344689, lng: 138.9316479 },
} as const;

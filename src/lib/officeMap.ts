/**
 * 会社概要の地図（Figma 4470:14228）。Google Maps JavaScript API で、デザインの色の地図に事務所のピンを立てる。
 * ブラウザ専用（window を使う）。React に依存しないので、ページの外でも単体で動かして確かめられる。
 *
 * API キーは NEXT_PUBLIC_GOOGLE_MAPS_API_KEY（Google Cloud 側で、使えるサイトを www.aikikaku.net と *.vercel.app に限る）。
 * キーが無い時・読み込めない時は、呼び出し側（OfficeMap）が今までの埋め込み（iframe）を出す。
 */

/** 事務所の位置（Google マップの「三島不動産のアイ企画」の座標） */
export const OFFICE_POSITION = { lat: 35.1344689, lng: 138.9316479 };

/** キー無しで出せる埋め込みの地図（同じ場所） */
export const OFFICE_EMBED_SRC = 'https://maps.google.com/maps?cid=16930601598602404106&z=16&hl=ja&output=embed';

/** Figma の地図の色: 地面 #f5f7f2・道路 白・公園 #e3ebe0。文字は公園の名前（#93b184）だけ出す */
export const OFFICE_MAP_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#f5f7f2' }] },
  { elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#e6eef0' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#e3ebe0' }] },
  { featureType: 'poi.park', elementType: 'labels.text', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#93b184' }] },
  { featureType: 'poi.park', elementType: 'labels.text.stroke', stylers: [{ visibility: 'off' }] },
];

/** ピン（Figma: 幅 18・高さ 26、緑 #738e64、中の丸 #4c5f43）。先端が事務所の位置を指す */
const PIN = { width: 18, height: 26 };
const PIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="${PIN.width * 2}" height="${PIN.height * 2}" viewBox="0 0 18 26"><path d="M9 0C4.03 0 0 4.03 0 9c0 6.2 9 17 9 17s9-10.8 9-17c0-4.97-4.03-9-9-9z" fill="#738e64"/><circle cx="9" cy="9" r="3.2" fill="#4c5f43"/></svg>`;

/** このファイルで使う分だけの Google Maps の型 */
interface MapsApi {
  maps: {
    Map: new (element: HTMLElement, options: Record<string, unknown>) => unknown;
    Marker: new (options: Record<string, unknown>) => unknown;
    Size: new (width: number, height: number) => unknown;
    Point: new (x: number, y: number) => unknown;
  };
}

declare global {
  interface Window {
    google?: MapsApi;
    /** キーが無効・このサイトが許可されていない時に、Google が呼ぶ関数 */
    gm_authFailure?: () => void;
    __officeMapReady?: () => void;
  }
}

let loading: Promise<MapsApi> | null = null;

/** Google Maps JavaScript API を 1 度だけ読み込む */
function loadMapsApi(apiKey: string): Promise<MapsApi> {
  if (window.google?.maps?.Map) return Promise.resolve(window.google);
  loading ??= new Promise<MapsApi>((resolve, reject) => {
    window.__officeMapReady = () => (window.google?.maps?.Map ? resolve(window.google) : reject(new Error('google.maps を読み込めなかった')));
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&language=ja&region=JP&loading=async&callback=__officeMapReady`;
    script.async = true;
    script.onerror = () => reject(new Error('Google マップのスクリプトを読み込めなかった'));
    document.head.appendChild(script);
  });
  return loading;
}

/**
 * element の中に、事務所の地図を出す。読み込めなかった時は reject する。
 * 地図の中の操作ボタンは出さない（Figma に無い）。拡大・移動は 2 本指か Ctrl + スクロール（ページのスクロールを邪魔しない）
 */
export async function mountOfficeMap(element: HTMLElement, apiKey: string): Promise<void> {
  const google = await loadMapsApi(apiKey);
  const map = new google.maps.Map(element, {
    center: OFFICE_POSITION,
    zoom: 17,
    styles: OFFICE_MAP_STYLES,
    backgroundColor: '#f5f7f2',
    disableDefaultUI: true,
    clickableIcons: false,
    keyboardShortcuts: false,
    gestureHandling: 'cooperative',
  });
  new google.maps.Marker({
    map,
    position: OFFICE_POSITION,
    title: 'アイ企画',
    icon: {
      url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(PIN_SVG)}`,
      scaledSize: new google.maps.Size(PIN.width, PIN.height),
      anchor: new google.maps.Point(PIN.width / 2, PIN.height),
    },
  });
}

import { PARKING_URL } from '@/lib/site';
import LinkBanner from './LinkBanner';

/**
 * 駐車場バナー（PC・SP 兼用）。Figma 4211:10353 (PC) / 4211:10741 (SP) に準拠。
 * リンク先は別サイトの駐車場マップ（parking.aikikaku.net）。ナビの「仲人」と同じく別タブで開く。
 * 見た目は LinkBanner（section PC py-[6rem] px-[2.8125rem] / SP pb-[3.75rem] px-4）。
 */
export default function ParkingBanner() {
  return (
    <LinkBanner
      href={PARKING_URL}
      label="駐車場を借りたい"
      title="三島市で駐車場をお探しの方へ"
      titleSp={<>三島市で駐車場を<br />お探しの方へ</>}
    />
  );
}

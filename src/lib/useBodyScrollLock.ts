import { useEffect } from 'react';
import { PC_MEDIA } from '@/lib/breakpoints';

// 固定を求めている部品の数。複数（SP メニューと絞り込みなど）が同時に求めても、最後の 1 つが外れるまで固定を保つ
let locks = 0;
let savedOverflow = '';

/**
 * active の間、後ろのページをスクロールさせない（body に overflow: hidden）。
 *
 * 開閉の操作の中で body を直接書き換えると、「閉じる」を通らずに部品が外れた時に固定が残る
 * （実測: SP で絞り込みを開いたままブラウザの「戻る」を押すと、戻った先のページがスクロールできなかった）。
 * effect の後始末で戻すので、部品が画面から外れた時も必ず解除される。
 */
export function useBodyScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    if (locks === 0) {
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) document.body.style.overflow = savedOverflow;
    };
  }, [active]);
}

/**
 * SP 専用の部品（メニュー・絞り込み・目次）を開いたまま画面を PC 幅（993px 以上。折りたたみを開いた画面などの横長の画面は 768px 以上）に広げた時に閉じる。
 * PC 幅では部品が表示されないので、閉じないとスクロールの固定だけが残る（タブレットを横向きにした時など）。
 */
export function useCloseOnDesktopWidth(active: boolean, close: () => void) {
  useEffect(() => {
    if (!active) return;
    const mq = window.matchMedia(PC_MEDIA);
    const onChange = () => mq.matches && close();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
    // close は毎回作り直される関数でよい（開いている間だけ登録し直す）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
}

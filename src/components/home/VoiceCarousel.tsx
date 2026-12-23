'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { CustomerVoice } from '@/types/microcms';
import NavigationSlideshow from '@/components/ui/content/NavigationSlideshow';
import { customerVoicePlainText } from '@/lib/customerVoicePlainText';

interface Props {
  voices: CustomerVoice[];
}

// #69/gkzW5eIRYKBs「カード1枚ずつ送る」: 1 ページ = カード 1 枚
// (PropertyCarousel と同じ 1 枚送りモデル)。dot はカード枚数分。
const PAGE_SIZE = 1;

/**
 * お客様の声カルーセル。Figma 4211:10009 (PC) / 4211:9317 (SP) 準拠。
 * - 1枚送り: dot/矢印クリックで voices[page] を track 左端に smooth scroll。
 * - dot はカード枚数分。初期 activePage=0。
 * - 渡された声をすべて並べる + 横スクロール peek (PC card w-644 / SP w-322)。
 * - 呼び出し側は getLatestCustomerVoices() で新しい順の5件だけを渡す。残りは「すべて見る」(/voice) で見せる。
 */
export default function VoiceCarousel({ voices }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const flexRef = useRef<HTMLDivElement>(null);
  const [activePage, setActivePage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(voices.length / PAGE_SIZE));

  useEffect(() => {
    const el = trackRef.current;
    const flex = flexRef.current;
    if (!el || !flex) return;
    const handleScroll = () => {
      const card = flex.children[0] as HTMLElement | undefined;
      if (!card) return;
      const cardWidth = card.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(flex).columnGap) || 0;
      const cardIdx = Math.max(0, Math.round(el.scrollLeft / (cardWidth + gap)));
      const page = Math.min(totalPages - 1, Math.floor(cardIdx / PAGE_SIZE));
      setActivePage(page);
    };
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [voices.length, totalPages]);

  const goToPage = (page: number) => {
    setActivePage(page);
    // SP: 該当ページ先頭のカードを track 左端に smooth scroll
    const el = trackRef.current;
    const flex = flexRef.current;
    if (!el || !flex) return;
    const card = flex.children[page * PAGE_SIZE] as HTMLElement | undefined;
    if (!card) return;
    const delta = card.getBoundingClientRect().left - el.getBoundingClientRect().left;
    el.scrollTo({ left: el.scrollLeft + delta, behavior: 'smooth' });
  };

  if (!voices.length) return null;

  return (
    <div className="max-w-[90rem] mx-auto">
      {/* PC/SP 共通: 全件レンダリング + 横スクロール peek。Figma 4211:10009 (PC w-644 h-350 peek 横並び) / 4211:10704 (SP w-322 peek)
          dot 切替で voices[page*3] を track 左端に smooth scroll → 「pagination で 4 件目から表示」が成立。 */}
      <div
        ref={trackRef}
        className="overflow-x-auto pl-4 tablet:pl-[4.6875rem] pb-4 scroll-smooth snap-x snap-mandatory scroll-pl-4 tablet:scroll-pl-[4.6875rem]"
        style={{ scrollbarWidth: 'none' }}
      >
        {/* カード間: SP 8px (Figma 4470:14831) / PC 12px (Figma 4470:14108) */}
        <div ref={flexRef} className="flex items-start gap-2 tablet:gap-3 min-w-max pr-4 tablet:pr-[4.6875rem]">
          {voices.map((voice) => (
            <div key={voice.id} className="w-[20.125rem] tablet:w-[40.25rem] shrink-0 snap-start">
              <VoiceCard voice={voice} />
            </div>
          ))}
        </div>
      </div>

      {/* Navigation-Slideshow (Figma 4211:11501 共通)。PC: カード下→ナビ 64px (Figma 4470:14108 gap-64)
          = track の pb-4(16) + mt-12(48) */}
      <div className="hidden tablet:block mt-12 px-[4.6875rem]">
        <NavigationSlideshow activePage={activePage} totalPages={totalPages} onPageChange={goToPage} href="/voice" />
      </div>
      {/* SP: カード下→ナビ 32px (Figma 4470:14831) = track の pb-4(16) + mt-4(16) */}
      <div className="tablet:hidden mt-4 px-4">
        <NavigationSlideshow activePage={activePage} totalPages={totalPages} onPageChange={goToPage} href="/voice" />
      </div>
    </div>
  );
}

function VoiceCard({ voice }: { voice: CustomerVoice }) {
  return (
    <div className="bg-cream rounded-xl tablet:rounded-3xl px-[1.8125rem] tablet:px-[3.625rem] pt-[1.875rem] tablet:pt-12 pb-12 tablet:pb-14">
      <div className="flex flex-col gap-2 tablet:gap-4">
        <Image
          src="/images/mock/quote-mark-blue.svg"
          alt=""
          width={32}
          height={24}
          className="w-4 h-3 tablet:w-8 tablet:h-6"
        />
        {/* 見出しなし (Figma Handoff 20260724 card-voice 4470:14108): タイトルは本文の1行目に置く。
            省略行数: SP 6行 (card-voice-sp 4470:14831 h-339) / PC 3行 (4470:14108) */}
        <p className="text-body-m font-gothic font-medium text-black line-clamp-6 tablet:line-clamp-3">
          {voice.title && (
            <>
              {voice.title}
              <br />
            </>
          )}
          {customerVoicePlainText(voice.content)}
        </p>
      </div>
      <div className="flex items-start gap-[0.375rem] tablet:gap-3 mt-6 tablet:mt-12 text-body-s tablet:text-body-m font-gothic font-medium text-dark-green flex-wrap">
        <div className="flex items-center">
          {voice.location && <span className="opacity-60">{voice.location}</span>}
          {voice.location && voice.propertyType && <span className="leading-[1.4]">｜</span>}
          {voice.propertyType && <span className="opacity-60">{voice.propertyType}</span>}
        </div>
        <span className="opacity-60">{voice.customerName}</span>
      </div>
    </div>
  );
}

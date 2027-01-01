import type { Metadata } from 'next';
import Script from 'next/script';
import { Shippori_Mincho, Zen_Kaku_Gothic_New } from 'next/font/google';
import './globals.css';
import Navigation from '@/components/ui/navigation/Navigation';
import Footer from '@/components/ui/footer/Footer';
import { Analytics } from '@vercel/analytics/next';
import MotionProvider from '@/components/common/MotionProvider';
import ImageLoadMarker from '@/components/common/ImageLoadMarker';
import { COMPANY, SITE_URL } from '@/lib/site';
import { Suspense } from 'react';
import { PaginationScrollRestorer } from '@/components/common/Pagination';
import NavigationProgress from '@/components/common/NavigationProgress';
import FontplusReloader from '@/components/common/FontplusReloader';
import { serializeJsonLd } from '@/lib/jsonLd';

const shipporiMincho = Shippori_Mincho({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-shippori-mincho',
  display: 'swap',
});

const zenKaku = Zen_Kaku_Gothic_New({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-zen-kaku',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'アイ企画 | 静岡県三島市の不動産情報',
    template: '%s | アイ企画',
  },
  description:
    '静岡県三島市を中心に、不動産の売買・賃貸情報をお届けします。物件探しから暮らしの情報まで、アイ企画にお任せください。',
  icons: {
    icon: '/icon.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'ja_JP',
    siteName: 'アイ企画',
    title: 'アイ企画 | 静岡県三島市の不動産情報',
    description:
      '静岡県三島市を中心に、不動産の売買・賃貸情報をお届けします。物件探しから暮らしの情報まで、アイ企画にお任せください。',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'アイ企画 | 静岡県三島市の不動産情報',
    description:
      '静岡県三島市を中心に、不動産の売買・賃貸情報をお届けします。物件探しから暮らしの情報まで、アイ企画にお任せください。',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // motion-ready は下の inline script がクライアントで付けるため、html の class 差分の警告を抑止。
    // data-scroll-behavior="smooth": globals.css の scroll-behavior: smooth はページ内の移動だけに効かせ、
    // ページ遷移で一番上へ戻す時は Next.js が一時的に auto にして即座に戻す（Next 16 からは、この属性が無いと
    // 遷移のたびに一番上までなめらかにスクロールする動きが見えてしまう。デザインレビュー H-JCOndZu3Mu）
    <html
      lang="ja"
      data-scroll-behavior="smooth"
      className={`${shipporiMincho.variable} ${zenKaku.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* FONTPLUS: 見出し用の筑紫Aオールド明朝。公式どおり全ページの head で読み込む */}
        <Script
          src="https://webfont.fontplus.jp/accessor/script/fontplus.js?gugNmqlYqjM%3D&box=y-7JPZhdpSI%3D&timeout=3"
          strategy="beforeInteractive"
        />
      </head>
      <body className="antialiased">
        {/* 表示演出（MotionProvider）の準備。main の描画前に html.motion-ready を付け、対象を最初から隠しておく
            （後から隠すと一瞬表示されてちらつく）。reduced-motion では付けない。
            MotionProvider が 4 秒以内に動かなければ外して、中身が見えなくなる事故を防ぐ */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var d=document.documentElement;d.classList.add('motion-ready');setTimeout(function(){if(!window.__motionReady)d.classList.remove('motion-ready')},4000)}catch(e){}})()",
          }}
        />
        {/* JS 無効時はフェードイン (#74) を無効化して確実に表示する */}
        <noscript>
          {/* eslint-disable-next-line react/no-danger */}
          <style dangerouslySetInnerHTML={{ __html: '.reveal{opacity:1!important;transform:none!important}' }} />
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd({
              '@context': 'https://schema.org',
              // 不動産会社（店舗のある事業者）。営業時間と位置も出す
              '@type': 'RealEstateAgent',
              name: COMPANY.name,
              url: SITE_URL,
              logo: `${SITE_URL}/icon.svg`,
              image: `${SITE_URL}/opengraph-image`,
              description:
                '静岡県三島市を中心に、不動産の売買・賃貸情報をお届けします。',
              address: {
                '@type': 'PostalAddress',
                streetAddress: COMPANY.street,
                addressLocality: COMPANY.locality,
                addressRegion: COMPANY.region,
                addressCountry: 'JP',
              },
              geo: { '@type': 'GeoCoordinates', latitude: COMPANY.position.lat, longitude: COMPANY.position.lng },
              telephone: COMPANY.tel,
              faxNumber: COMPANY.fax,
              openingHoursSpecification: {
                '@type': 'OpeningHoursSpecification',
                dayOfWeek: COMPANY.openDays,
                opens: COMPANY.opens,
                closes: COMPANY.closes,
              },
              foundingDate: '1986-12',
              areaServed: {
                '@type': 'Place',
                name: '静岡県三島市',
              },
            }),
          }}
        />
        <Navigation />
        <main className="min-h-screen">{children}</main>
        <MotionProvider />
        {/* 写真の読み込みが終わったら印を付け、写真の枠のスケルトンの明滅を止める */}
        <ImageLoadMarker />
        <Suspense fallback={null}>
          <PaginationScrollRestorer />
          <NavigationProgress />
          <FontplusReloader />
        </Suspense>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}

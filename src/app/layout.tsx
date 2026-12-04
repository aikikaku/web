import type { Metadata } from 'next';
import { Shippori_Mincho, Zen_Kaku_Gothic_New } from 'next/font/google';
import './globals.css';
import Navigation from '@/components/ui/navigation/Navigation';
import Footer from '@/components/ui/footer/Footer';
import { Analytics } from '@vercel/analytics/next';
import { COMPANY, SITE_URL } from '@/lib/site';
import { Suspense } from 'react';
import { PaginationScrollRestorer } from '@/components/common/Pagination';
import NavigationProgress from '@/components/common/NavigationProgress';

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
    // data-scroll-behavior="smooth": globals.css の scroll-behavior: smooth をページ内の移動だけに効かせる。
    // Next 16 から、これが無いとページ遷移でも一番上までなめらかにスクロールして戻ってしまう
    <html lang="ja" className={`${shipporiMincho.variable} ${zenKaku.variable}`} data-scroll-behavior="smooth">
      <body className="antialiased">
        {/* JS 無効時はフェードイン (#74) を無効化して確実に表示する */}
        <noscript>
          {/* eslint-disable-next-line react/no-danger */}
          <style dangerouslySetInnerHTML={{ __html: '.reveal{opacity:1!important;transform:none!important}' }} />
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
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
        <Suspense fallback={null}>
          <PaginationScrollRestorer />
          <NavigationProgress />
        </Suspense>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}

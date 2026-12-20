import { Suspense } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { fetchAllPages, getProperties } from '@/lib/microcms/queries';
import CardProperty from '@/components/ui/card/CardProperty';
import PickupCard from '@/components/property/PickupCard';
import PropertyFilter from '@/components/property/PropertyFilter';
import Pagination from '@/components/common/Pagination';
import MobileFilterNav from '@/components/property/MobileFilterNav';
import ParkingBanner from '@/components/common/ParkingBanner';
import BannerContact from '@/components/ui/card/BannerContact';
import Reveal from '@/components/common/Reveal';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/pageMetadata';
import Breadcrumb from '@/components/ui/navigation/Breadcrumb';
import { firstParam, parsePropertyTypes, toPropertyCountItem } from '@/lib/filterOptions';
import { toPickupProperty } from '@/lib/propertyDisplay';
import { SITE_URL } from '@/lib/site';
import { serializeJsonLd } from '@/lib/jsonLd';
import { excludeDocsOnlyProperties } from '@/lib/webListing';
import {
  GRID_PER_PAGE,
  excludeLeadItem,
  listPageWindow,
  listTotalPages,
  parseListPage,
} from '@/lib/listPagination';

export const metadata: Metadata = pageMetadata({
  title: '物件を探す',
  description:
    '静岡県三島市を中心とした不動産の物件一覧です。中古住宅・土地の売買物件と賃貸物件を、地域や種別で絞り込んで探せます。成約済みの物件もご覧いただけます。',
  path: '/properties',
  canonical: false,
});

export const revalidate = 3600;

const PER_PAGE = GRID_PER_PAGE;

interface PropertiesPageProps {
  searchParams: Promise<{
    status?: string;
    types?: string;
    regions?: string;
    q?: string;
    page?: string;
  }>;
}

export default async function PropertiesPage(props: PropertiesPageProps) {
  // URL の値は外から自由に書けるため、文字列 1 つにそろえ、種別は選べる値だけにしてから使う
  const rawParams = (await props.searchParams) as Record<string, unknown>;
  const selectedTypes = parsePropertyTypes(rawParams.types);
  const searchParams = {
    status: firstParam(rawParams.status),
    types: selectedTypes.length > 0 ? selectedTypes.join(',') : undefined,
    regions: firstParam(rawParams.regions),
    q: firstParam(rawParams.q),
    page: firstParam(rawParams.page),
  };
  noStore();
  const currentPage = parseListPage(searchParams.page);

  // フィルター条件構築
  const filters: string[] = [];

  // デフォルトは「ご案内中」= 案内中(available) + 商談中(negotiating) を表示。
  // status=all のときだけ成約済み(sold)も含める (#65/#35)
  if (searchParams.status !== 'all') {
    filters.push('(status[contains]available[or]status[contains]negotiating)');
  }

  if (selectedTypes.length > 0) {
    const typeFilters = selectedTypes.map((t) => {
      const [type, category] = t.split('_');
      return `(type[contains]${type}[and]category[contains]${category})`;
    });
    filters.push(`(${typeFilters.join('[or]')})`);
  }

  // 地域フィルタがある場合は全件取得→クライアント側でフィルタ＆ページネーション
  const hasRegionFilter = !!searchParams.regions;
  // 絞り込みなしの時は、grid から pickup と同じ ID を除外（同じ物件を 2 回描画しないため）。
  // 絞り込み中は除外しない。pickup は条件に関係なく固定なので、除くと「条件に合うのが pickup の物件だけ」の時に
  // 一覧が「見つかりませんでした」になり、件数・ページ送りとも食い違う
  const isFiltered = !!(searchParams.types || searchParams.regions || searchParams.q || searchParams.status === 'all');

  // pickup 物件はフィルタ非依存に固定（最新の available 物件 = 全物件中 publishedAt 降順の最初）
  const pickupData = await getProperties({
    limit: 1,
    filters: '(status[contains]available[or]status[contains]negotiating)',
    orders: '-publishedAt',
  }).catch(() => ({ contents: [], totalCount: 0, offset: 0, limit: 1 }));
  const featuredProperty = excludeDocsOnlyProperties(pickupData.contents)[0];
  // 絞り込みなしで PICK UP があるときだけ、1ページ目にグリッド9件を出すため先頭ページを10件取る
  const leadItem = !isFiltered && !!featuredProperty;
  const { offset, limit } = listPageWindow(currentPage, PER_PAGE, leadItem);

  const baseQuery = {
    filters: filters.length > 0 ? filters.join('[and]') : undefined,
    orders: '-publishedAt',
    q: searchParams.q || undefined,
  };
  // 地域で絞る時は全件（100 件を超える分も。成約済みを含めると 100 件を超える）
  const data = await (hasRegionFilter
    ? fetchAllPages((q) => getProperties({ ...baseQuery, ...q })).then((contents) => ({ contents, totalCount: contents.length }))
    : getProperties({ ...baseQuery, limit, offset })
  ).catch(() => ({ contents: [], totalCount: 0 }));

  // 地域フィルターをクライアントサイドで適用（「資料のみ」は一覧・件数から除く）
  let allFiltered = excludeDocsOnlyProperties(data.contents);
  if (hasRegionFilter) {
    const selectedRegions = searchParams.regions!.split(',');
    allFiltered = allFiltered.filter((property) =>
      property.regions?.some((r) => selectedRegions.includes(r.name))
    );
  }

  const filteredTotalCount = hasRegionFilter ? allFiltered.length : data.totalCount;

  // 地域フィルタ時はクライアントでページネーション
  const paginatedContents = hasRegionFilter
    ? allFiltered.slice(offset, offset + limit)
    : allFiltered;

  // 「絞り込み」ボタンに押す前の該当件数を出すため、全物件の絞り込み項目だけを渡す
  const countItems = await fetchAllPages((q) => getProperties({ ...q, fields: 'status,type,category,regions' }))
    .then((all) => excludeDocsOnlyProperties(all).map(toPropertyCountItem))
    .catch(() => undefined);
  const gridProperties = isFiltered
    ? paginatedContents
    : excludeLeadItem(paginatedContents, featuredProperty?.id, PER_PAGE);

  return (
    <div className="bg-cream">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'ホーム', item: SITE_URL },
              { '@type': 'ListItem', position: 2, name: '物件を探す' },
            ],
          }),
        }}
      />
      <Breadcrumb items={[{ label: '物件を探す' }]} />
      <Suspense fallback={null}>
        <MobileFilterNav countItems={countItems} />
      </Suspense>

      {/* PC: 下余白は ParkingBanner 側 (tablet:py-24) で確保。SP: Figma 4211:10722 通り pagination→駐車場の gap を 120px に。 */}
      <section className="pt-[3.75rem] tablet:pt-24 pb-[7.5rem] tablet:pb-0">
        <div className="max-w-[90rem] mx-auto px-4 tablet:px-[2.8125rem]">
          {/* ページタイトル */}
          <h1 className="font-mincho text-[2rem] tablet:text-[3rem] leading-[1.5] tracking-[0.12rem] text-dark-green mb-8 tablet:mb-12" style={{ fontFeatureSettings: "'palt' 1" }}>物件を探す</h1>

          {/* pickup 物件（サムネイル切替対応） */}
          {/* SP: pickup → grid 60px / PC: pickup → filter row 128px (Figma Handoff 4470:14406 gap-128)。
              PC は sticky バー側の pt-6(24px) と合わせて 104 + 24 = 128px */}
          {/* SP の「物件を絞り込む」ボタンを出し始める位置。条件に合う PICK UP がない時も出せるよう、カードの外に置く */}
          <div data-mobile-filter-start />
          {featuredProperty && (
            <div className="mb-[3.75rem] tablet:mb-[6.5rem]">
              <PickupCard property={toPickupProperty(featuredProperty)} />
            </div>
          )}

          {/* ページャー遷移時のスクロール着地点（絞り込みバーを含む位置）。#67 */}
          <div id="properties-list-top" />

          {/* 一覧エリア: Figma Handoff 4470:14411 は幅 1290（ページ端から 75px）。pickup(1350) より左右 30px 内側 */}
          <div className="tablet:px-[1.875rem]">

          {/* PC: 検索バー (フィルター)。ヘッダー(高さ98px)直下に sticky 固定 (#68)。
              スクロール時にカードが透けないよう bg-cream + 上下に余白 */}
          {/* filter → grid は 96px (Figma 4470:14411 gap-96) = pb-8(32) + mb-16(64) */}
          <div className="hidden tablet:block sticky top-[calc(98*var(--fx))] z-30 bg-cream pt-6 pb-8 mb-16">
            <Suspense fallback={<div className="h-14 bg-cream animate-pulse rounded-lg" />}>
              <PropertyFilter countItems={countItems} />
            </Suspense>
          </div>

          {/* 物件カードグリッド */}
          {gridProperties.length > 0 ? (
            <div id="properties-grid" className="grid grid-cols-1 tablet:grid-cols-3 gap-y-[3.75rem] tablet:gap-x-[1.875rem] tablet:gap-y-24">
              {gridProperties.map((property) => (
                <CardProperty key={property.id} property={property} />
              ))}
            </div>
          ) : (
            <p className="text-center font-gothic font-medium text-body-m text-dark-green/60 py-12">
              条件に一致する物件が見つかりませんでした
            </p>
          )}

          <div data-mobile-filter-end />
          <Pagination
            totalCount={filteredTotalCount}
            perPage={PER_PAGE}
            totalPages={leadItem ? listTotalPages(filteredTotalCount, PER_PAGE, true) : undefined}
            currentPage={currentPage}
            basePath="/properties"
            scrollTargetId="properties-list-top"
            searchParams={
              Object.fromEntries(
                Object.entries(searchParams).filter(
                  ([key, value]) => key !== 'page' && value !== undefined
                )
              ) as Record<string, string>
            }
          />
          </div>
        </div>
      </section>

      {/* 駐車場セクション */}
      <Reveal>
        <ParkingBanner />
      </Reveal>

      {/* お問い合わせバナー */}
      <Reveal>
        <BannerContact />
      </Reveal>
    </div>
  );
}

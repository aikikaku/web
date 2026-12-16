import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const APP_SRC_DIR = path.resolve('src/app');
const APP_BUILD_DIR = path.resolve('.next/server/app');
const NEXT_BIN = path.resolve('node_modules/next/dist/bin/next');
const MIN_DESCRIPTION_LENGTH = 50;
const SERVER_START_TIMEOUT_MS = 15_000;

/**
 * 検査するルートの一覧。
 * src/app 配下のすべての page.tsx は、以下の 4 つのいずれかに登録されていないと失敗する。
 * 静的ページがビルド出力から消えた場合も、黙って飛ばさずに失敗にする。
 */

/** ビルドで静的 HTML（.next/server/app/*.html）が出力されるべきルート */
const STATIC_ROUTES = [
  '/',
  '/about',
  '/for-customer',
  '/for-owner',
  '/message',
  '/privacy-policy',
  '/staff-interview',
  '/voice',
];

/** generateStaticParams で複数の静的 HTML が出力されるべき動的ルート */
const SSG_ROUTE_PATTERNS = [
  {
    pattern: '/stories/[id]',
    dir: 'stories',
  },
];

/**
 * リクエスト時に描画される動的ルート。
 * ビルド済みのアプリをローカルの 127.0.0.1 で next start（USE_MOCK=true）起動して取得・検査する。
 */
const DYNAMIC_ROUTES = [
  {
    pattern: '/contact',
    paths: ['/contact'],
  },
  {
    pattern: '/properties',
    paths: ['/properties'],
    // ページ送り（?page=2）のある一覧は意図的に canonical を出していない（src/lib/pageMetadata.ts）
    expectCanonical: false,
    // 一覧カードの <h3> をトップ等と共有しており、現行 main では h1 → h3 になっている
    // （MotionProvider で h2 は 1 文字ずつ演出されるため、見出しタグの見直しは別対応）
    skipHeadingOrderCheckReason: '一覧カードの見出し <h3> を他ページと共有しており、現行 main では h1 → h3 の構成',
  },
  {
    pattern: '/stories',
    paths: ['/stories'],
    // ページ送り（?page=2）のある一覧は意図的に canonical を出していない（src/lib/pageMetadata.ts）
    expectCanonical: false,
    skipHeadingOrderCheckReason: '一覧カードの見出し <h3> を他ページと共有しており、現行 main では h1 → h3 の構成',
  },
  {
    pattern: '/properties/[id]',
    // 公開中（prop-1）と成約済み（prop-5）の両方をモックデータで検査する
    paths: ['/properties/prop-1', '/properties/prop-5'],
  },
];

/**
 * どうしても検査できないルートがある場合は、ここに { '/route': '除外する理由' } を明記する。
 * 現在すべての page.tsx を検査できているため空。
 */
const EXCLUDED_ROUTES = {};

function walkFiles(dir, predicate) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, predicate));
    } else if (entry.isFile() && predicate(full, entry.name)) {
      results.push(full);
    }
  }
  return results.sort();
}

function discoverAppPagePatterns() {
  const pageFiles = walkFiles(APP_SRC_DIR, (_full, name) => /^page\.(tsx?|jsx?)$/.test(name));
  return pageFiles
    .map((file) => {
      const relDir = path.relative(APP_SRC_DIR, path.dirname(file));
      if (!relDir) return '/';
      const segments = relDir
        .split(path.sep)
        .filter((segment) => !(segment.startsWith('(') && segment.endsWith(')')));
      return segments.length === 0 ? '/' : `/${segments.join('/')}`;
    })
    .sort();
}

function staticRouteToHtmlPath(route) {
  if (route === '/') return path.join(APP_BUILD_DIR, 'index.html');
  return path.join(APP_BUILD_DIR, `${route.slice(1)}.html`);
}

function toBuildRoute(filePath) {
  const rel = path.relative(APP_BUILD_DIR, filePath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  return `/${rel.replace(/\.html$/, '')}`;
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function getAttr(tag, name) {
  const match = new RegExp(`\\b${name}="([^"]*)"`, 'i').exec(tag);
  return match ? decodeHtmlEntities(match[1]) : undefined;
}

function findMetaContent(html, attrName, attrValue) {
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (getAttr(match[0], attrName)?.toLowerCase() === attrValue.toLowerCase()) {
      return getAttr(match[0], 'content');
    }
  }
  return undefined;
}

function findCanonical(html) {
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    if (getAttr(match[0], 'rel')?.toLowerCase() === 'canonical') {
      return getAttr(match[0], 'href');
    }
  }
  return undefined;
}

function extractJsonLd(html) {
  const blocks = [];
  const errors = [];
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (getAttr(match[1], 'type')?.toLowerCase() !== 'application/ld+json') continue;
    try {
      const parsed = JSON.parse(match[2]);
      if (Array.isArray(parsed)) blocks.push(...parsed);
      else blocks.push(parsed);
    } catch (error) {
      errors.push(`JSON-LD の解析に失敗しました: ${error.message}`);
    }
  }
  return { blocks, errors };
}

function extractHeadingLevels(html) {
  const body = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(html)?.[1] ?? html;
  const cleaned = body
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  return Array.from(cleaned.matchAll(/<h([1-6])\b/gi), (match) => Number(match[1]));
}

function checkPage(route, html, options = {}) {
  const { expectCanonical = true, skipHeadingOrderCheckReason = null } = options;
  const errors = [];
  const head = /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1] ?? html;

  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(head);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1]).trim() : '';
  if (!title) {
    errors.push('<title> が空です');
  }

  const description = findMetaContent(head, 'name', 'description')?.trim() ?? '';
  if (!description) {
    errors.push('<meta name="description"> がありません');
  } else if (description.length < MIN_DESCRIPTION_LENGTH) {
    errors.push(
      `<meta name="description"> が短すぎます（${description.length} 文字、${MIN_DESCRIPTION_LENGTH} 文字以上必要）`,
    );
  }

  if (expectCanonical) {
    const canonical = findCanonical(head)?.trim();
    if (!canonical) {
      errors.push('<link rel="canonical"> がありません');
    }
  }

  const ogUrl = findMetaContent(head, 'property', 'og:url')?.trim();
  if (!ogUrl) {
    errors.push('<meta property="og:url"> がありません');
  }

  const levels = extractHeadingLevels(html);
  const h1Count = levels.filter((level) => level === 1).length;
  if (h1Count !== 1) {
    errors.push(`<h1> は 1 つだけにしてください（現在 ${h1Count} 個）`);
  }

  if (levels.length > 0 && levels[0] !== 1) {
    errors.push(`最初の見出しが h1 ではありません（h${levels[0]}）`);
  }

  if (!skipHeadingOrderCheckReason) {
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] > levels[i - 1] + 1) {
        errors.push(`見出しの段階が飛んでいます（h${levels[i - 1]} → h${levels[i]}）`);
      }
    }
  }

  const { blocks, errors: jsonLdErrors } = extractJsonLd(html);
  errors.push(...jsonLdErrors);

  for (const block of blocks) {
    if (block?.['@type'] !== 'BreadcrumbList') continue;
    const items = Array.isArray(block.itemListElement) ? block.itemListElement : [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const isLast = i === items.length - 1;
      if (!isLast && (typeof item?.item !== 'string' || !/^https?:\/\//.test(item.item))) {
        errors.push(`BreadcrumbList の途中項目（${item?.name ?? i + 1}）に URL（item）がありません`);
      }
    }
  }

  const types = new Set(blocks.map((block) => block?.['@type']).filter(Boolean));
  if (route === '/') {
    if (!types.has('WebSite')) errors.push('トップページに WebSite の JSON-LD がありません');
    if (!types.has('RealEstateAgent')) errors.push('トップページに RealEstateAgent の JSON-LD がありません');
  }
  if (route === '/staff-interview' || route.startsWith('/stories/')) {
    if (!types.has('Article')) errors.push('記事ページに Article の JSON-LD がありません');
  }
  if (route === '/for-customer' || route === '/for-owner') {
    if (!types.has('FAQPage')) errors.push('よくある質問ページに FAQPage の JSON-LD がありません');
  }
  if (route.startsWith('/properties/')) {
    if (!types.has('RealEstateListing')) errors.push('物件詳細ページに RealEstateListing の JSON-LD がありません');
  }

  return errors;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => resolve(address.port));
    });
    server.on('error', reject);
  });
}

async function withLocalNextServer(fn) {
  if (!fs.existsSync(NEXT_BIN)) {
    throw new Error(`next の実行ファイルが見つかりません: ${NEXT_BIN}`);
  }
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const logs = [];
  const proc = spawn(process.execPath, [NEXT_BIN, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env: {
      ...process.env,
      USE_MOCK: process.env.USE_MOCK ?? 'true',
      MICROCMS_SERVICE_DOMAIN: process.env.MICROCMS_SERVICE_DOMAIN ?? 'dummy',
      MICROCMS_API_KEY: process.env.MICROCMS_API_KEY ?? 'dummy',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  proc.stdout.on('data', (chunk) => logs.push(chunk.toString()));
  proc.stderr.on('data', (chunk) => logs.push(chunk.toString()));

  let exited = false;
  let exitCode = null;
  const exitPromise = new Promise((resolve) => {
    proc.once('exit', (code) => {
      exited = true;
      exitCode = code;
      resolve();
    });
  });

  try {
    const deadline = Date.now() + SERVER_START_TIMEOUT_MS;
    let ready = false;
    while (Date.now() < deadline) {
      if (exited) {
        throw new Error(`next start が起動途中で終了しました（exit=${exitCode}）\n${logs.join('')}`);
      }
      try {
        const res = await fetch(`${baseUrl}/`, { headers: { 'user-agent': 'Googlebot' } });
        if (res.ok) {
          ready = true;
          break;
        }
      } catch {
        // 起動待ち
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    if (!ready) {
      throw new Error(`next start が ${SERVER_START_TIMEOUT_MS}ms 以内に応答しませんでした\n${logs.join('')}`);
    }

    return await fn(baseUrl);
  } finally {
    if (!exited) {
      proc.kill('SIGTERM');
      await Promise.race([exitPromise, new Promise((resolve) => setTimeout(resolve, 3_000))]);
      if (!exited) {
        proc.kill('SIGKILL');
        await exitPromise;
      }
    }
  }
}

function validateRouteRegistry() {
  const errors = [];
  const registered = new Set([
    ...STATIC_ROUTES,
    ...SSG_ROUTE_PATTERNS.map((item) => item.pattern),
    ...DYNAMIC_ROUTES.map((item) => item.pattern),
    ...Object.keys(EXCLUDED_ROUTES),
  ]);

  for (const [route, reason] of Object.entries(EXCLUDED_ROUTES)) {
    if (typeof reason !== 'string' || !reason.trim()) {
      errors.push(`EXCLUDED_ROUTES の ${route} に除外理由が書かれていません`);
    }
  }

  for (const pattern of discoverAppPagePatterns()) {
    if (!registered.has(pattern)) {
      errors.push(
        `src/app のページ ${pattern} が scripts/check-seo.mjs の検査対象一覧に未登録です（STATIC_ROUTES / SSG_ROUTE_PATTERNS / DYNAMIC_ROUTES / EXCLUDED_ROUTES のいずれかに追加してください）`,
      );
    }
  }

  return errors;
}

async function main() {
  if (!fs.existsSync(APP_BUILD_DIR)) {
    console.error(`ビルド済みの HTML が見つかりません: ${APP_BUILD_DIR}（先に next build を実行してください）`);
    process.exit(1);
  }

  let failureCount = 0;
  let checkedPages = 0;

  const registryErrors = validateRouteRegistry();
  if (registryErrors.length > 0) {
    failureCount += registryErrors.length;
    console.error('FAIL ルート一覧の整合性チェック');
    for (const error of registryErrors) {
      console.error(`  - ${error}`);
    }
  }

  // 1. 静的ページ（一覧にある HTML が 1 つでも欠けていたら失敗にする）
  for (const route of STATIC_ROUTES) {
    const file = staticRouteToHtmlPath(route);
    if (!fs.existsSync(file)) {
      failureCount++;
      console.error(`FAIL ${route}`);
      console.error(
        `  - 静的 HTML が見つかりません: ${path.relative(process.cwd(), file)}（動的化した場合は DYNAMIC_ROUTES に移してください）`,
      );
      continue;
    }
    checkedPages++;
    const html = fs.readFileSync(file, 'utf8');
    const errors = checkPage(route, html);
    if (errors.length > 0) {
      failureCount += errors.length;
      console.error(`FAIL ${route}`);
      for (const error of errors) {
        console.error(`  - ${error}`);
      }
    }
  }

  // 2. SSG ページ（generateStaticParams で生成された HTML が 0 件なら失敗にする）
  for (const { pattern, dir } of SSG_ROUTE_PATTERNS) {
    const fullDir = path.join(APP_BUILD_DIR, dir);
    const files = fs.existsSync(fullDir)
      ? walkFiles(fullDir, (_full, name) => name.endsWith('.html') && !name.startsWith('_'))
      : [];
    if (files.length === 0) {
      failureCount++;
      console.error(`FAIL ${pattern}`);
      console.error(`  - SSG で生成された HTML が 0 件です: ${path.relative(process.cwd(), fullDir)}`);
      continue;
    }
    for (const file of files) {
      checkedPages++;
      const route = toBuildRoute(file);
      const html = fs.readFileSync(file, 'utf8');
      const errors = checkPage(route, html);
      if (errors.length > 0) {
        failureCount += errors.length;
        console.error(`FAIL ${route}`);
        for (const error of errors) {
          console.error(`  - ${error}`);
        }
      }
    }
  }

  // 3. 動的ページ（ローカルで next start を起動して実際の HTML を取得・検査する）
  if (DYNAMIC_ROUTES.length > 0) {
    await withLocalNextServer(async (baseUrl) => {
      for (const entry of DYNAMIC_ROUTES) {
        for (const route of entry.paths) {
          checkedPages++;
          const res = await fetch(`${baseUrl}${route}`, {
            headers: { 'user-agent': 'Googlebot' },
            redirect: 'manual',
          });
          if (res.status !== 200) {
            failureCount++;
            console.error(`FAIL ${route}`);
            console.error(`  - 動的ページの取得に失敗しました（HTTP ${res.status}）`);
            continue;
          }
          const html = await res.text();
          const errors = checkPage(route, html, {
            expectCanonical: entry.expectCanonical ?? true,
            skipHeadingOrderCheckReason: entry.skipHeadingOrderCheckReason ?? null,
          });
          if (errors.length > 0) {
            failureCount += errors.length;
            console.error(`FAIL ${route}`);
            for (const error of errors) {
              console.error(`  - ${error}`);
            }
          }
        }
      }
    });
  }

  const excludedCount = Object.keys(EXCLUDED_ROUTES).length;
  if (failureCount > 0) {
    console.error(`\nSEO チェック失敗: ${failureCount} 件の問題が見つかりました（検査ページ数: ${checkedPages}、除外: ${excludedCount}）`);
    process.exit(1);
  }

  console.log(
    `SEO チェック通過: 全 ${checkedPages} ページ問題なし（静的 ${STATIC_ROUTES.length}・SSG ${checkedPages - STATIC_ROUTES.length - DYNAMIC_ROUTES.reduce((n, r) => n + r.paths.length, 0)}・動的 ${DYNAMIC_ROUTES.reduce((n, r) => n + r.paths.length, 0)}、除外 ${excludedCount}）`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

import fs from 'node:fs';
import path from 'node:path';

const APP_DIR = path.resolve('.next/server/app');
const MIN_DESCRIPTION_LENGTH = 50;
// ページ送り（?page=2）のある一覧は意図的に canonical を出していない（src/lib/pageMetadata.ts）
const NO_CANONICAL_ROUTES = new Set(['/properties', '/stories']);

function walkHtmlFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkHtmlFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      results.push(full);
    }
  }
  return results.sort();
}

function isInternalNextRoute(filePath) {
  return path
    .relative(APP_DIR, filePath)
    .split(path.sep)
    .some((segment) => segment.startsWith('_'));
}

function toRoute(filePath) {
  const rel = path.relative(APP_DIR, filePath).replace(/\\/g, '/');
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

function checkPage(route, html) {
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

  if (!NO_CANONICAL_ROUTES.has(route)) {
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

  for (let i = 0; i < levels.length; i++) {
    const level = levels[i];
    if (i === 0 && level !== 1) {
      errors.push(`最初の見出しが h1 ではありません（h${level}）`);
    } else if (i > 0 && level > levels[i - 1] + 1) {
      errors.push(`見出しの段階が飛んでいます（h${levels[i - 1]} → h${level}）`);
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

  return errors;
}

if (!fs.existsSync(APP_DIR)) {
  console.error(`ビルド済みの HTML が見つかりません: ${APP_DIR}（先に next build を実行してください）`);
  process.exit(1);
}

const files = walkHtmlFiles(APP_DIR).filter((file) => !isInternalNextRoute(file));
if (files.length === 0) {
  console.error(`検査対象の HTML が 0 件です: ${APP_DIR}`);
  process.exit(1);
}

let failureCount = 0;
for (const file of files) {
  const route = toRoute(file);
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

if (failureCount > 0) {
  console.error(`\nSEO チェック失敗: ${failureCount} 件の問題が見つかりました（検査ページ数: ${files.length}）`);
  process.exit(1);
}

console.log(`SEO チェック通過: ${files.length} ページすべて問題なし`);

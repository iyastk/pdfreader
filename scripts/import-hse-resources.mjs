#!/usr/bin/env node
/**
 * Reusable Bulk-Import Pipeline for Kerala HS First (+1) & HS Second (+2)
 * Usage:
 *   node scripts/import-hse-resources.mjs            # Fetch, classify, write preview + src/data/hse-resources.json
 *   node scripts/import-hse-resources.mjs --dry-run  # Fetch, classify, write data/hse-import-preview.json only
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const IS_DRY_RUN = process.argv.includes('--dry-run');
const DELAY_MS = 1100;
const REQUEST_TIMEOUT_MS = 15000;
const MAX_SUBPAGES_PER_SOURCE = 8;
const MAX_TOTAL_SUBPAGES = 55;

const USER_AGENT =
  'Mozilla/5.0 (compatible; KeralaStudyReaderBot/1.0; +https://pdfreader-gold.vercel.app)';

const SEED_SOURCES = [
  {
    sourceName: 'HSSLive',
    url: 'https://www.hsslive.in/p/higher-secondary-plus-oneclass-11-study.html',
    defaultLevel: 'hs1',
  },
  {
    sourceName: 'HSSLive',
    url: 'https://www.hsslive.in/p/academics.html',
    defaultLevel: 'hs2',
  },
  {
    sourceName: 'HSSLive',
    url: 'https://www.hsslive.in/2021/08/class-10-to-12-previous-questions.html',
    defaultLevel: null,
  },
  {
    sourceName: 'HSSLive (Kaithang)',
    url: 'https://www.hsslive.in/2020/01/kaithang-hss-quick-notes.html',
    defaultLevel: null,
  },
  {
    sourceName: 'HSSLive',
    url: 'https://www.hsslive.in/2017/07/higher-secondary-plus-one-plus-two-scheme.html',
    defaultLevel: null,
  },
  {
    sourceName: 'HSS Reporter',
    url: 'https://www.hssreporter.com/2023/06/plus-one-previous-years-qp-answers.html',
    defaultLevel: 'hs1',
  },
  {
    sourceName: 'HSS Reporter',
    url: 'https://www.hssreporter.com/2023/06/plus-two-previous-years-qp-answers.html',
    defaultLevel: 'hs2',
  },
  {
    sourceName: 'A+ Blog',
    url: 'https://www.aplusblog.in/',
    defaultLevel: null,
  },
  {
    sourceName: 'A+ Blog',
    url: 'https://www.aplusblog.in/2020/01/hse-plus-one-and-plus-two-question-bank.html?m=1',
    defaultLevel: null,
  },
  {
    sourceName: 'Kerala Notes',
    url: 'https://www.keralanotes.com/2021/06/plus-one-study-notes-pdf-download-kerala-notes.html?m=1',
    defaultLevel: 'hs1',
  },
  {
    sourceName: 'Kerala Notes',
    url: 'https://www.keralanotes.com/2021/05/plus-two-study-notes-pdf-download-kerala-notes.html?m=1',
    defaultLevel: 'hs2',
  },
  {
    sourceName: 'SCERT / KITE Samagra',
    url: 'https://samagra.kite.kerala.gov.in/',
    defaultLevel: null,
  },
];

// Subject mapping matching DHSE_SUBJECT_SEEDS in src/data/dhseCatalog.ts
const SUBJECT_RULES = [
  { slug: 'communicative-english', stream: 'humanities', patterns: [/communicative\s*english/i] },
  { slug: 'computer-applications', stream: 'commerce', patterns: [/computer\s*application/i] },
  { slug: 'computer-science', stream: 'science', patterns: [/computer\s*science/i, /\bcs\b/i] },
  { slug: 'business-studies', stream: 'commerce', patterns: [/business\s*stud/i] },
  { slug: 'political-science', stream: 'humanities', patterns: [/political\s*science/i, /\bpolitics\b/i] },
  { slug: 'home-science', stream: 'science', patterns: [/home\s*science/i] },
  { slug: 'islamic-history', stream: 'humanities', patterns: [/islamic\s*history/i] },
  { slug: 'gandhian-studies', stream: 'humanities', patterns: [/gandhian/i] },
  { slug: 'social-work', stream: 'humanities', patterns: [/social\s*work/i] },
  { slug: 'biology', stream: 'science', patterns: [/biology/i, /botany/i, /zoology/i] },
  { slug: 'physics', stream: 'science', patterns: [/physics/i] },
  { slug: 'chemistry', stream: 'science', patterns: [/chemistry/i] },
  { slug: 'mathematics', stream: 'science', patterns: [/mathematics/i, /\bmaths\b/i] },
  { slug: 'statistics', stream: 'science', patterns: [/statistics/i] },
  { slug: 'electronics', stream: 'science', patterns: [/electronic/i] },
  { slug: 'geology', stream: 'science', patterns: [/geology/i] },
  { slug: 'psychology', stream: 'humanities', patterns: [/psychology/i] },
  { slug: 'accountancy', stream: 'commerce', patterns: [/accountanc/i, /\bafs\b/i, /\bca\b.*account/i] },
  { slug: 'economics', stream: 'commerce', patterns: [/economic/i] },
  { slug: 'history', stream: 'humanities', patterns: [/\bhistory\b/i] },
  { slug: 'geography', stream: 'humanities', patterns: [/geography/i] },
  { slug: 'sociology', stream: 'humanities', patterns: [/sociology/i] },
  { slug: 'journalism', stream: 'humanities', patterns: [/journalism/i] },
  { slug: 'philosophy', stream: 'humanities', patterns: [/philosophy/i] },
  { slug: 'english', stream: 'languages', patterns: [/\benglish\b/i] },
  { slug: 'malayalam', stream: 'languages', patterns: [/malayalam/i] },
  { slug: 'hindi', stream: 'languages', patterns: [/\bhindi\b/i] },
  { slug: 'arabic', stream: 'languages', patterns: [/\barabic\b/i] },
  { slug: 'sanskrit', stream: 'languages', patterns: [/sanskrit/i] },
  { slug: 'urdu', stream: 'languages', patterns: [/\burdu\b/i] },
];

const AUTHOR_PATTERNS = [
  { name: 'Vijayabheri (Malappuram)', pattern: /vijayabheri|vijayaberi/i },
  { name: 'Vidhyaposhini', pattern: /vidhyaposhini|vidyaposhini/i },
  { name: 'Smile & Splash', pattern: /smile\s*&?\s*splash/i },
  { name: 'Kaithang (Pathanamthitta)', pattern: /kaithang/i },
  { name: 'Unnathi', pattern: /unnathi/i },
  { name: 'Arike', pattern: /\barike\b/i },
  { name: 'DIET', pattern: /\bdiet\b/i },
  { name: 'SCERT / Samagra', pattern: /scert|samagra/i },
  { name: 'DHSE Kerala', pattern: /\bdhse\b/i },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function decodeHtmlEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' '));
}

async function fetchHtml(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
      signal: controller.signal,
    });
    if (!res.ok) {
      return { ok: false, status: res.status, error: `HTTP ${res.status}`, html: '' };
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      return { ok: false, status: res.status, error: `Non-HTML (${contentType})`, html: '' };
    }
    const html = await res.text();
    return { ok: true, status: res.status, html };
  } catch (err) {
    return { ok: false, status: 0, error: err?.message || 'Fetch error', html: '' };
  } finally {
    clearTimeout(timeout);
  }
}

function extractPageTitle(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? stripTags(m[1]) : '';
}

function extractAnchors(html, baseUrl) {
  const anchors = [];
  // Focus on main content if possible, else full body
  const anchorRegex = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRegex.exec(html)) !== null) {
    const rawHref = decodeHtmlEntities(match[1]).trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:') || rawHref.startsWith('mailto:')) {
      continue;
    }
    let resolvedHref = rawHref;
    try {
      resolvedHref = new URL(rawHref, baseUrl).toString();
    } catch {
      continue;
    }
    const text = stripTags(match[2]);
    // Grab ~220 chars before anchor for heading/label context
    const ctxStart = Math.max(0, match.index - 220);
    const context = stripTags(html.slice(ctxStart, match.index));
    anchors.push({ href: resolvedHref, text, context });
  }
  return anchors;
}

function parseResourceUrl(rawUrl) {
  if (!rawUrl) return null;
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();

  // Skip Drive folders (require folder browsing / not single PDF)
  if (host.includes('drive.google.com') && url.pathname.includes('/drive/folders')) {
    return null;
  }
  // Skip login / auth / social
  if (
    host.includes('accounts.google.com') ||
    host.includes('facebook.com') ||
    host.includes('twitter.com') ||
    host.includes('whatsapp.com') ||
    host.includes('t.me') ||
    host.includes('youtube.com')
  ) {
    return null;
  }

  // Google Drive file link
  if (host.includes('drive.google.com') || host.includes('docs.google.com')) {
    const fileMatch = rawUrl.match(/\/file\/d\/([a-zA-Z0-9_-]{15,})/);
    if (fileMatch) {
      const fileId = fileMatch[1];
      return {
        kind: 'drive',
        fileId,
        driveUrl: `https://drive.google.com/file/d/${fileId}/view`,
        previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      };
    }
    const idParam = url.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]{15,}$/.test(idParam)) {
      return {
        kind: 'drive',
        fileId: idParam,
        driveUrl: `https://drive.google.com/file/d/${idParam}/view`,
        previewUrl: `https://drive.google.com/file/d/${idParam}/preview`,
      };
    }
    const docsMatch = rawUrl.match(/docs\.google\.com\/(?:document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]{15,})/);
    if (docsMatch) {
      const fileId = docsMatch[1];
      return {
        kind: 'drive',
        fileId,
        driveUrl: `https://docs.google.com/file/d/${fileId}/view`,
        previewUrl: `https://docs.google.com/file/d/${fileId}/preview`,
      };
    }
    return null;
  }

  // Direct .pdf URL
  if (url.pathname.toLowerCase().endsWith('.pdf')) {
    return {
      kind: 'pdf',
      fileId: null,
      driveUrl: rawUrl,
      previewUrl: rawUrl,
    };
  }

  return null;
}

function detectLevel(text, pageTitle, pageUrl, defaultLevel) {
  const combined = `${text} ${pageTitle} ${pageUrl}`.toLowerCase();

  const hasHs1 =
    /\bplus\s*one\b|\bplus\s*1\b|\bhs\s*first\b|\bhse\s*first\b|\bclass\s*11\b|\bstd\s*11\b|\bxi\b|\+1\b/.test(
      combined
    );
  const hasHs2 =
    /\bplus\s*two\b|\bplus\s*2\b|\bhs\s*second\b|\bhse\s*second\b|\bclass\s*12\b|\bstd\s*12\b|\bxii\b|\+2\b/.test(
      combined
    );
  const isSslcOnly =
    /\bsslc\b|\bclass\s*10\b|\bstd\s*10\b|\b10th\b/.test(text.toLowerCase()) && !hasHs1 && !hasHs2;

  if (isSslcOnly) return null; // Skip SSLC-only entries to preserve existing SSLC dataset

  // Prioritize explicit mention in the anchor text itself
  const textLower = text.toLowerCase();
  if (/\bplus\s*one\b|\bplus\s*1\b|\+1\b|\bclass\s*11\b|\bfirst\s*year\b/.test(textLower)) return 'hs1';
  if (/\bplus\s*two\b|\bplus\s*2\b|\+2\b|\bclass\s*12\b|\bsecond\s*year\b/.test(textLower)) return 'hs2';

  if (hasHs1 && !hasHs2) return 'hs1';
  if (hasHs2 && !hasHs1) return 'hs2';
  if (defaultLevel) return defaultLevel;
  return null;
}

function detectSubject(text, context, pageTitle, pageUrl) {
  // Check anchor text first, then context, then pageTitle/url
  const searchOrder = [text, `${text} ${context}`, `${pageTitle} ${pageUrl}`];
  for (const chunk of searchOrder) {
    for (const rule of SUBJECT_RULES) {
      if (rule.patterns.some((p) => p.test(chunk))) {
        return { slug: rule.slug, stream: rule.stream };
      }
    }
  }
  return null;
}

function detectResourceType(text, context, pageTitle) {
  const combined = `${text} ${context} ${pageTitle}`.toLowerCase();
  if (/answer\s*key|scoring\s*key|\bkey\b/.test(text.toLowerCase())) return 'answer-key';
  if (/practical|lab\s*manual|record/.test(combined)) return 'practical';
  if (/syllabus|scheme\s*of\s*work|weightage/.test(combined)) return 'syllabus';
  if (/diet\s*module|equip\s*module/.test(combined)) return 'diet-module';
  if (/model\s*exam|samagra|pre-?board|christmas|onam|first\s*term|second\s*term/.test(combined)) {
    return 'model-exam';
  }
  if (/question\s*paper|\bqp\b|previous\s*(year|question)|annual\s*exam|public\s*exam|\bsay\b|improvement/.test(combined)) {
    return 'question-paper';
  }
  if (/note|focus\s*area|quick\s*note|capsule|study\s*material|summary|kaithang|vijayabheri|vidhyaposhini/.test(combined)) {
    return 'notes';
  }
  return 'notes';
}

function detectMedium(text) {
  const upper = text.toUpperCase();
  if (/\[EM\]|\(EM\)|\bEM\b|ENGLISH\s*MEDIUM/.test(upper)) return 'EM';
  if (/\[MM\]|\(MM\)|\bMM\b|MALAYALAM\s*MEDIUM/.test(upper)) return 'MM';
  return undefined;
}

function detectYear(text, pageTitle) {
  const m = `${text} ${pageTitle}`.match(/\b(202[0-6]|201[89])\b/);
  return m ? Number(m[1]) : undefined;
}

function detectTerm(text, pageTitle) {
  const combined = `${text} ${pageTitle}`.toLowerCase();
  if (/onam|first\s*term/.test(combined)) return 'Onam / First Term';
  if (/christmas|second\s*term/.test(combined)) return 'Christmas / Second Term';
  if (/model\s*exam/.test(combined)) return 'Model Exam';
  if (/\bsay\b|improvement/.test(combined)) return 'SAY / Improvement';
  if (/public\s*exam|annual\s*exam|march/.test(combined)) return 'Public Exam';
  return undefined;
}

function detectAuthor(text, context, pageTitle) {
  const combined = `${text} ${context} ${pageTitle}`;
  for (const rule of AUTHOR_PATTERNS) {
    if (rule.pattern.test(combined)) return rule.name;
  }
  return undefined;
}

function buildReadableTitle(rawText, context, level, subjectSlug, resourceType) {
  let clean = rawText.replace(/download|click\s*here|pdf/gi, '').replace(/\s+/g, ' ').trim();
  if (clean.length < 8 || /^(here|link|set\s*[a-z0-9]|part\s*\d+|paper\s*\d+)$/i.test(clean)) {
    const ctxTail = context.split(/[|\-–:•]/).pop()?.trim() || '';
    const prefix = level === 'hs1' ? 'Plus One' : 'Plus Two';
    const subjLabel = subjectSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    clean = [prefix, subjLabel, ctxTail, clean].filter(Boolean).join(' - ');
  }
  return clean.slice(0, 140);
}

function isRelevantSubpage(href, text, seedOrigin) {
  try {
    const u = new URL(href);
    if (u.origin !== seedOrigin) return false;
    if (!u.pathname.endsWith('.html') && !u.pathname.includes('/p/')) return false;
    const hay = `${u.pathname} ${text}`.toLowerCase();
    if (/privacy|contact|about|disclaimer|terms|label\/|search\?/.test(hay)) return false;
    return /plus-?one|plus-?two|\+1|\+2|higher-secondary|hs|physics|chemistry|math|biology|botany|zoology|computer|accountanc|business|economics|history|political|geography|sociology|psychology|english|malayalam|hindi|arabic|sanskrit|urdu|question|notes|answer|scheme|syllabus|kaithang|vijayabheri/.test(
      hay
    );
  } catch {
    return false;
  }
}

async function main() {
  console.log(`🚀 Starting Kerala HSE (+1 / +2) resource import (${IS_DRY_RUN ? 'DRY-RUN' : 'LIVE'})...`);

  const visitedPages = new Set();
  const blockedSources = [];
  const subpageQueue = [];
  const collected = [];
  const seenKeys = new Set();

  function processPageAnchors(html, pageUrl, sourceMeta) {
    const pageTitle = extractPageTitle(html);
    const anchors = extractAnchors(html, pageUrl);
    const seedOrigin = new URL(pageUrl).origin;
    let subpagesQueuedHere = 0;

    for (const anchor of anchors) {
      const parsed = parseResourceUrl(anchor.href);
      if (parsed) {
        const dedupeKey = parsed.fileId ? `drive:${parsed.fileId}` : `url:${parsed.previewUrl}`;
        if (seenKeys.has(dedupeKey)) continue;

        const level = detectLevel(anchor.text, pageTitle, pageUrl, sourceMeta.defaultLevel);
        if (!level) continue;

        const subj = detectSubject(anchor.text, anchor.context, pageTitle, pageUrl);
        if (!subj) continue;

        const resourceType = detectResourceType(anchor.text, anchor.context, pageTitle);
        const medium = detectMedium(`${anchor.text} ${anchor.context}`);
        const year = detectYear(anchor.text, pageTitle);
        const term = detectTerm(anchor.text, pageTitle);
        const author = detectAuthor(anchor.text, anchor.context, pageTitle);
        const title = buildReadableTitle(anchor.text, anchor.context, level, subj.slug, resourceType);
        const categoryId = `${level}-${subj.stream}-${subj.slug}`;
        const slugId = parsed.fileId
          ? `${level}-${subj.slug}-${parsed.fileId.slice(0, 12)}`
          : `${level}-${subj.slug}-${Buffer.from(parsed.previewUrl).toString('base64url').slice(0, 12)}`;

        seenKeys.add(dedupeKey);
        collected.push({
          id: slugId,
          title,
          categoryId,
          level,
          stream: subj.stream,
          resourceType,
          ...(medium ? { medium } : {}),
          ...(year ? { year } : {}),
          ...(term ? { term } : {}),
          driveUrl: parsed.driveUrl,
          ...(parsed.fileId ? { fileId: parsed.fileId } : {}),
          sourceName: sourceMeta.sourceName,
          sourceUrl: pageUrl,
          ...(author ? { author } : {}),
          addedAt: new Date().toISOString().slice(0, 10),
        });
      } else if (
        sourceMeta.isSeed &&
        subpagesQueuedHere < MAX_SUBPAGES_PER_SOURCE &&
        subpageQueue.length < MAX_TOTAL_SUBPAGES &&
        isRelevantSubpage(anchor.href, anchor.text, seedOrigin) &&
        !visitedPages.has(anchor.href)
      ) {
        subpageQueue.push({
          url: anchor.href,
          sourceName: sourceMeta.sourceName,
          defaultLevel: detectLevel(anchor.text, pageTitle, anchor.href, sourceMeta.defaultLevel),
          isSeed: false,
        });
        subpagesQueuedHere++;
      }
    }
  }

  // 1. Crawl seed pages
  for (const seed of SEED_SOURCES) {
    if (visitedPages.has(seed.url)) continue;
    visitedPages.add(seed.url);
    console.log(`Fetching seed: ${seed.url}`);
    const res = await fetchHtml(seed.url);
    if (!res.ok) {
      console.warn(`  ⚠️ Blocked/failed (${res.error}): ${seed.url}`);
      blockedSources.push({ sourceName: seed.sourceName, url: seed.url, reason: res.error });
    } else {
      processPageAnchors(res.html, seed.url, { ...seed, isSeed: true });
    }
    await sleep(DELAY_MS);
  }

  // 2. Crawl queued subject subpages
  for (const sub of subpageQueue) {
    if (visitedPages.has(sub.url)) continue;
    visitedPages.add(sub.url);
    console.log(`Fetching subpage: ${sub.url}`);
    const res = await fetchHtml(sub.url);
    if (!res.ok) {
      blockedSources.push({ sourceName: sub.sourceName, url: sub.url, reason: res.error });
    } else {
      processPageAnchors(res.html, sub.url, sub);
    }
    await sleep(DELAY_MS);
  }

  // Sort: prioritize recent years (2026 -> 2024 -> older), then hs1/hs2
  collected.sort((a, b) => (Number(b.year || 0) - Number(a.year || 0)) || a.level.localeCompare(b.level));

  // Build summary report: level -> stream -> subject -> resourceType
  const summary = {
    totalCollected: collected.length,
    byLevel: { hs1: 0, hs2: 0 },
    breakdown: {},
    blockedSources,
  };

  for (const item of collected) {
    summary.byLevel[item.level] = (summary.byLevel[item.level] || 0) + 1;
    summary.breakdown[item.level] ??= {};
    summary.breakdown[item.level][item.stream] ??= {};
    summary.breakdown[item.level][item.stream][item.categoryId] ??= {};
    summary.breakdown[item.level][item.stream][item.categoryId][item.resourceType] =
      (summary.breakdown[item.level][item.stream][item.categoryId][item.resourceType] || 0) + 1;
  }

  // Write staging preview file
  const dataDir = path.join(ROOT_DIR, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const previewPath = path.join(dataDir, 'hse-import-preview.json');
  fs.writeFileSync(previewPath, JSON.stringify({ generatedAt: new Date().toISOString(), summary, items: collected }, null, 2));
  console.log(`\n✅ Wrote staging preview: ${previewPath}`);

  if (!IS_DRY_RUN) {
    const outPath = path.join(ROOT_DIR, 'src', 'data', 'hse-resources.json');
    fs.writeFileSync(outPath, JSON.stringify(collected, null, 2));
    console.log(`✅ Integrated ${collected.length} items into: ${outPath}`);
  } else {
    console.log('ℹ️ Dry-run mode: skipped writing src/data/hse-resources.json');
  }

  console.log('\n📊 Summary:');
  console.log(`   Total Valid Links: ${summary.totalCollected}`);
  console.log(`   HS First (+1):     ${summary.byLevel.hs1}`);
  console.log(`   HS Second (+2):    ${summary.byLevel.hs2}`);
  console.log(`   Blocked/Skipped:   ${blockedSources.length}`);
}

main().catch((err) => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});


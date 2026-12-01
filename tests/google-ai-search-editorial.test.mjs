import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assessEditorialIndexReadiness} from '../static-source/lib/editorial-quality.mjs';
import {readWebpExifMetadata} from '../static-source/lib/editorial-webp-metadata.mjs';
import {editorialSeoMap} from '../static-source/lib/editorial-seo-map.mjs';
import {editorialCoverMap} from '../static-source/lib/editorial-cover-map.mjs';
import {isNewsArticle} from '../static-source/lib/news.mjs';

const archive = JSON.parse(await readFile(new URL('../research/daily/2026-12-02-articles.json', import.meta.url), 'utf8'));
const matches = archive.entries.filter(entry => entry.id === 'google-tambah-data-ai-search-console-panduan-seo-bisnis');
assert.equal(matches.length, 1, 'the daily archive must contain exactly one idempotent entry');
const entry = matches[0];
const draft = entry.editorial_draft;

test('Google Search AI analysis passes editorial quality and source checks', () => {
  assert.equal(entry.content_status, 'published');
  assert.equal(draft.content_status, 'published');
  assert.equal(entry.article_schema, undefined);
  assert.equal(draft.article_schema, 'BlogPosting');
  assert.ok(draft.body.length >= 30);
  assert.ok(entry.draft_word_count >= 900);
  assert.ok(draft.source_urls.some(url => url.includes('blog.google')));
  assert.ok(draft.source_urls.some(url => url.includes('developers.google.com/search/blog/2026/12/search-generative-ai-insights')));
  assert.equal(entry.media_duplicate_count, 0);
  assert.equal(entry.main_duplicate_count, 0);
  assert.ok(draft.internal_links_verified.every(link => link.status === 'published'));
  assert.equal(isNewsArticle({id:draft.id,category:draft.category,title:draft.title}), false);
  const quality = assessEditorialIndexReadiness({
    id:draft.id,title:draft.title,category:draft.category,summary:draft.summary,body:draft.body,
    source_urls:draft.source_urls,cover_image_url:draft.cover_image_url,image:draft.image,
    image_alt:draft.image_alt,image_caption:draft.image_caption,image_credit:draft.image_credit,
    image_license:draft.image_license,image_source_url:draft.image_source_url,published_at:null
  }, Date.parse('2026-12-02T02:02:11+07:00'));
  assert.equal(quality.indexReady, true, JSON.stringify(quality.issues));
});

test('Google Search analysis cover is a 16:9 WebP with AI provenance metadata', async () => {
  const bytes = await readFile(new URL('../public-assets/editorial-covers/google-search-console-ai-search-insights-2026.webp', import.meta.url));
  assert.equal(bytes.subarray(0,4).toString(), 'RIFF');
  assert.equal(bytes.subarray(8,12).toString(), 'WEBP');
  assert.equal(bytes.subarray(12,16).toString(), 'VP8X');
  const width = 1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16);
  const height = 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16);
  assert.equal(width, 480);
  assert.equal(height, 270);
  assert.equal(width * 9, height * 16);
  const metadata = readWebpExifMetadata(bytes);
  assert.equal(metadata.artist, 'OpenAI Image Generation');
  assert.match(metadata.software, /BisaBikinWeb Indonesia/);
  assert.match(metadata.userComment, /Ilustrasi AI/);
});

test('SEO metadata and cover registry point to the same editorial asset', () => {
  assert.equal(editorialSeoMap['google-tambah-data-ai-search-console-panduan-seo-bisnis'].title, 'Google Tambah Data AI Search Console: Panduan SEO Bisnis');
  assert.equal(editorialSeoMap['google-tambah-data-ai-search-console-panduan-seo-bisnis'].description, 'Google menambah klik dan CTR AI Search di Search Console. Pelajari Favorites, kelompok kueri, impression share, dan langkah praktis bagi website bisnis.');
  assert.equal(editorialCoverMap['google-tambah-data-ai-search-console-panduan-seo-bisnis'], 'https://bisabikinweb.site/editorial-covers/google-search-console-ai-search-insights-2026.webp');
  assert.match(draft.image_alt, /^Ilustrasi AI/);
  assert.match(draft.image_caption, /^Ilustrasi AI/);
  assert.equal(draft.image_source_url, draft.image);
});

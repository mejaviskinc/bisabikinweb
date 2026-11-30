import test from 'node:test';
import assert from 'node:assert/strict';
import { splitEditorialLinks } from '../static-source/lib/editorial-links.mjs';

test('converts labeled Markdown links into safe internal anchors', () => {
  const parts = splitEditorialLinks('Baca [panduan ekspor](https://bisabikinweb.site/artikel/website-ekspor/).');
  assert.deepEqual(parts, [
    { type: 'text', value: 'Baca ' },
    {
      type: 'link',
      label: 'panduan ekspor',
      href: 'https://bisabikinweb.site/artikel/website-ekspor/',
      external: false
    },
    { type: 'text', value: '.' }
  ]);
});

test('keeps bare HTTPS URLs clickable and preserves trailing punctuation', () => {
  const parts = splitEditorialLinks('Sumber: https://example.com/aturan.');
  assert.deepEqual(parts, [
    { type: 'text', value: 'Sumber: ' },
    {
      type: 'link',
      label: 'https://example.com/aturan',
      href: 'https://example.com/aturan',
      external: true
    },
    { type: 'text', value: '.' }
  ]);
});

test('does not create anchors for unsafe or credential-bearing URLs', () => {
  const input = 'Tolak [tautan](javascript:alert(1)) dan [akun](https://user:pass@example.com/).';
  assert.deepEqual(splitEditorialLinks(input), [{ type: 'text', value: input }]);
});

// Narrow WebP EXIF normalizer for the two owner-approved main-site AI news covers only.
// The visible CMS alt/caption/credit/license disclosure remains mandatory; this adds the same exact Unicode disclosure to EXIF UserComment.
export const approvedAiNewsExifDescriptions = Object.freeze({
  'bimtek-k3l-kemendag-surabaya-206-peserta-2026.webp': 'Ilustrasi AI — bukan dokumentasi peristiwa. Visualisasi generik seminar pelatihan K3L.',
  'bi-kemendag-mou-umkm-ekspor-2031-2026.webp': 'Ilustrasi AI — bukan dokumentasi peristiwa. Visualisasi generik penandatanganan nota kesepahaman.'
});

const encodeUtf16Be = value => {
  const little = Buffer.from(String(value), 'utf16le');
  for (let i = 0; i < little.length; i += 2) {
    const first = little[i]; little[i] = little[i + 1]; little[i + 1] = first;
  }
  return little;
};

const asciiEntry = (tag, value) => ({tag, type: 2, value: Buffer.from(String(value) + '\0', 'ascii')});
const undefinedEntry = (tag, value) => ({tag, type: 7, value});

const buildTiff = description => {
  const asciiDescription = description.replace(' — ', ' - ');
  const entries = [
    asciiEntry(270, asciiDescription),
    asciiEntry(305, 'OpenAI Image Generation'),
    asciiEntry(315, 'OpenAI Image Generation'),
    undefinedEntry(37510, Buffer.concat([Buffer.from('UNICODE\0', 'ascii'), encodeUtf16Be(description)]))
  ].sort((a, b) => a.tag - b.tag);
  const ifdOffset = 8;
  const dataOffset = ifdOffset + 2 + entries.length * 12 + 4;
  const data = [];
  const rows = [];
  for (const entry of entries) {
    const length = entry.value.length;
    let slot;
    if (length <= 4) slot = Buffer.concat([entry.value, Buffer.alloc(4 - length)]);
    else {
      const offset = dataOffset + data.reduce((sum, item) => sum + item.length, 0);
      slot = Buffer.alloc(4); slot.writeUInt32BE(offset, 0);
      data.push(entry.value);
      if (entry.value.length % 2) data.push(Buffer.from([0]));
    }
    const row = Buffer.alloc(12);
    row.writeUInt16BE(entry.tag, 0);
    row.writeUInt16BE(entry.type, 2);
    row.writeUInt32BE(length, 4);
    slot.copy(row, 8);
    rows.push(row);
  }
  const count = Buffer.alloc(2); count.writeUInt16BE(entries.length, 0);
  const nextIfd = Buffer.alloc(4);
  return Buffer.concat([Buffer.from('MM\0*'), Buffer.from([0,0,0,8]), count, ...rows, nextIfd, ...data]);
};

const webpChunks = bytes => {
  if (!Buffer.isBuffer(bytes) || bytes.subarray(0, 4).toString() !== 'RIFF' || bytes.subarray(8, 12).toString() !== 'WEBP') throw new Error('Expected a WebP RIFF buffer');
  const chunks = [];
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const type = bytes.subarray(offset, offset + 4).toString();
    const size = bytes.readUInt32LE(offset + 4);
    const end = offset + 8 + size;
    if (end > bytes.length) throw new Error('Truncated WebP chunk: ' + type);
    chunks.push({type, payload: bytes.subarray(offset + 8, end)});
    offset = end + (size % 2);
  }
  if (chunks.length === 0 || chunks[0].type !== 'VP8X') throw new Error('Expected extended WebP with VP8X metadata container');
  return chunks;
};

const parseTiff = bytes => {
  const little = bytes.subarray(0, 2).toString() === 'II';
  const big = bytes.subarray(0, 2).toString() === 'MM';
  if (!little && !big) throw new Error('Invalid EXIF TIFF byte order');
  const u16 = offset => little ? bytes.readUInt16LE(offset) : bytes.readUInt16BE(offset);
  const u32 = offset => little ? bytes.readUInt32LE(offset) : bytes.readUInt32BE(offset);
  const ifd = u32(4); const count = u16(ifd); const result = {};
  for (let i = 0; i < count; i++) {
    const pos = ifd + 2 + i * 12;
    const tag = u16(pos); const type = u16(pos + 2); const length = u32(pos + 4);
    if (![2, 7].includes(type)) continue;
    const inline = length <= 4;
    const start = inline ? pos + 8 : u32(pos + 8);
    const value = bytes.subarray(start, start + length);
    if (tag === 270 || tag === 305 || tag === 315) result[tag] = value.toString('ascii').replace(/\0+$/, '');
    if (tag === 37510 && value.subarray(0, 8).toString() === 'UNICODE\0') {
      const textBytes = value.subarray(8);
      let text = '';
      for (let j = 0; j + 1 < textBytes.length; j += 2) text += String.fromCharCode(textBytes.readUInt16BE(j));
      result.userComment = text.replace(/\0+$/, '');
    }
  }
  result.imageDescription = result[270] || '';
  result.software = result[305] || '';
  result.artist = result[315] || '';
  return result;
};

export const readWebpExifMetadata = bytes => {
  const exif = webpChunks(bytes).find(chunk => chunk.type === 'EXIF');
  if (!exif) throw new Error('WebP EXIF chunk is missing');
  return parseTiff(exif.payload);
};

export const patchWebpExifDisclosure = (bytes, description) => {
  if (!String(description).startsWith('Ilustrasi AI — bukan dokumentasi peristiwa')) throw new Error('AI news EXIF disclosure is not exact');
  const chunks = webpChunks(bytes);
  if (!chunks.some(chunk => chunk.type === 'EXIF')) throw new Error('WebP EXIF chunk is missing');
  const exif = buildTiff(String(description));
  const encoded = chunks.map(chunk => {
    const payload = chunk.type === 'EXIF' ? exif : chunk.payload;
    const header = Buffer.alloc(8);
    header.write(chunk.type, 0, 4, 'ascii'); header.writeUInt32LE(payload.length, 4);
    return Buffer.concat([header, payload, payload.length % 2 ? Buffer.from([0]) : Buffer.alloc(0)]);
  });
  const body = Buffer.concat(encoded);
  const riff = Buffer.alloc(12);
  riff.write('RIFF', 0, 4, 'ascii'); riff.writeUInt32LE(body.length + 4, 4); riff.write('WEBP', 8, 4, 'ascii');
  return Buffer.concat([riff, body]);
};

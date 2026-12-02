/** Shared multipart helpers for admin + eco upload APIs. */

export const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export const BLOCKED_IMAGE_MIMES = new Set([
  'image/heic',
  'image/heif',
  'image/avif',
  'image/tiff',
  'image/tif',
  'image/bmp',
  'image/svg+xml',
]);

export const ALLOWED_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif';

export type UploadBlob = {
  name: string;
  type: string;
  size: number;
  arrayBuffer: () => Promise<ArrayBuffer>;
};

export function isUploadBlob(value: FormDataEntryValue): value is UploadBlob & FormDataEntryValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Blob).arrayBuffer === 'function' &&
    typeof (value as Blob).size === 'number' &&
    (value as Blob).size > 0
  );
}

export function sniffImageMime(buffer: Buffer, filename: string, declared: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.heic') || lower.endsWith('.heif')) return 'image/heic';
  if (lower.endsWith('.avif')) return 'image/avif';
  if (lower.endsWith('.tif') || lower.endsWith('.tiff')) return 'image/tiff';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';

  if (declared && declared !== 'application/octet-stream' && declared.startsWith('image/')) {
    return declared === 'image/jpg' ? 'image/jpeg' : declared;
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'image/png';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (
    buffer.length >= 6 &&
    (buffer.toString('ascii', 0, 6) === 'GIF87a' || buffer.toString('ascii', 0, 6) === 'GIF89a')
  ) {
    return 'image/gif';
  }
  // HEIC/HEIF often start with ftyp....heic / heif / mif1
  if (buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buffer.toString('ascii', 8, 12).toLowerCase();
    if (brand.includes('heic') || brand.includes('heif') || brand.includes('mif1') || brand.includes('msf1')) {
      return 'image/heic';
    }
    if (brand.includes('avif')) return 'image/avif';
  }
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (declared === 'application/pdf' || lower.endsWith('.pdf')) return 'application/pdf';
  return declared || '';
}

export function isAllowedImageMime(mime: string) {
  const normalized = mime === 'image/jpg' ? 'image/jpeg' : mime;
  return ALLOWED_IMAGE_MIMES.has(normalized);
}

export function collectUploadFiles(form: FormData): UploadBlob[] {
  const out: UploadBlob[] = [];
  const seen = new Set<object>();
  for (const key of ['files', 'file', 'photos', 'photo', 'image', 'avatar']) {
    for (const item of form.getAll(key)) {
      if (!isUploadBlob(item) || seen.has(item as object)) continue;
      seen.add(item as object);
      out.push({
        name: 'name' in item && typeof item.name === 'string' && item.name ? item.name : 'upload.bin',
        type: 'type' in item && typeof item.type === 'string' ? item.type : '',
        size: item.size,
        arrayBuffer: () => item.arrayBuffer(),
      });
    }
  }
  return out;
}

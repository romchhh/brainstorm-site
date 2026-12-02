import { ALLOWED_IMAGE_ACCEPT, ALLOWED_IMAGE_MIMES, BLOCKED_IMAGE_MIMES } from '@/lib/cms/uploadParse';

export type UploadedFile = {
  url: string;
  urls: string[];
};

export { ALLOWED_IMAGE_ACCEPT };

const ALLOWED_EXT = /\.(jpe?g|png|webp|gif)$/i;
const BLOCKED_EXT = /\.(heic|heif|avif|tiff?|bmp|svg)$/i;

export function isSupportedImageFile(file: File) {
  if (!file || file.size <= 0) return false;
  const name = file.name || '';
  const type = (file.type || '').toLowerCase();

  if (BLOCKED_EXT.test(name) || BLOCKED_IMAGE_MIMES.has(type)) return false;
  if (type === 'image/jpg') return true;
  if (type && ALLOWED_IMAGE_MIMES.has(type)) return true;
  // Some browsers leave type empty for camera rolls — allow only by safe extension
  if (!type && ALLOWED_EXT.test(name)) return true;
  return false;
}

export function isSupportedAdminFile(file: File) {
  if (!file || file.size <= 0) return false;
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return true;
  return isSupportedImageFile(file);
}

export function filterImageFiles(files: FileList | File[] | null): File[] {
  if (!files?.length) return [];
  return Array.from(files).filter(isSupportedImageFile);
}

export function filterAdminUploadFiles(files: FileList | File[] | null): File[] {
  if (!files?.length) return [];
  return Array.from(files).filter(isSupportedAdminFile);
}

async function postUpload(endpoint: string, file: File, field = 'files'): Promise<UploadedFile> {
  const body = new FormData();
  body.append(field, file, file.name || 'upload.jpg');
  const res = await fetch(endpoint, { method: 'POST', body });
  const data = await res.json().catch(() => ({} as Record<string, unknown>));
  if (!res.ok || data.ok === false) {
    const code = typeof data.error === 'string' ? data.error : 'upload_failed';
    throw new Error(code);
  }
  const urls = Array.isArray(data.urls)
    ? (data.urls as string[])
    : data.url
      ? [String(data.url)]
      : Array.isArray(data.files)
        ? (data.files as { url?: string }[]).map((f) => String(f.url || '')).filter(Boolean)
        : [];
  if (!urls.length) throw new Error('empty_response');
  return { url: urls[0], urls };
}

/** One-by-one like HomeHub — avoids body-size / trailing-slash issues on batches. */
export async function uploadAdminImage(file: File): Promise<UploadedFile> {
  if (!isSupportedAdminFile(file)) throw new Error('unsupported_type');
  return postUpload('/api/admin/uploads/', file, 'files');
}

export async function uploadEcoImage(file: File): Promise<UploadedFile> {
  if (!isSupportedImageFile(file)) throw new Error('unsupported_type');
  return postUpload('/api/eco/uploads/', file, 'file');
}

export async function uploadAdminImages(files: File[]): Promise<UploadedFile[]> {
  const saved: UploadedFile[] = [];
  for (const file of files) {
    saved.push(await uploadAdminImage(file));
  }
  return saved;
}

export async function uploadEcoImages(files: File[]): Promise<UploadedFile[]> {
  const saved: UploadedFile[] = [];
  for (const file of files) {
    saved.push(await uploadEcoImage(file));
  }
  return saved;
}

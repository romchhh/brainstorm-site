import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { requireEcoUser } from '@/lib/eco/session';
import { getUploadsDir, uid } from '@/lib/cms/store';
import { optimizeUploadedImage, publicMediaUrl } from '@/lib/cms/media';
import { collectUploadFiles, isAllowedImageMime, sniffImageMime } from '@/lib/cms/uploadParse';

export const runtime = 'nodejs';

const MAX = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const { error } = await requireEcoUser();
  if (error) return error;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_form' }, { status: 413 });
  }

  const files = collectUploadFiles(form);
  if (!files.length) {
    return NextResponse.json({ ok: false, error: 'no_files' }, { status: 400 });
  }

  const uploadsDir = getUploadsDir();
  const urls: string[] = [];
  const saved: { filename: string; url: string }[] = [];

  for (const file of files.slice(0, 6)) {
    if (file.size > MAX) {
      return NextResponse.json({ ok: false, error: 'too_large' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mime = sniffImageMime(buffer, file.name, file.type);
    if (!isAllowedImageMime(mime)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'unsupported_type',
          mime: mime || file.type || 'unknown',
          message: 'Підтримуються лише JPG, PNG, WEBP, GIF. HEIC/HEIF не приймаються.',
        },
        { status: 400 },
      );
    }

    const optimized = await optimizeUploadedImage(buffer, mime);
    const filename = `${uid('eco')}${optimized.ext}`;
    fs.writeFileSync(path.join(uploadsDir, filename), optimized.buffer);
    const url = publicMediaUrl(filename);
    urls.push(url);
    saved.push({ filename, url });
  }

  return NextResponse.json({ ok: true, url: urls[0], urls, files: saved });
}

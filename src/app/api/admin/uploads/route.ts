import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/cms/session';
import { getUploadsDir, maintainCmsDatabase, uid } from '@/lib/cms/store';
import { optimizeUploadedImage, publicMediaUrl } from '@/lib/cms/media';
import { collectUploadFiles, isAllowedImageMime, sniffImageMime } from '@/lib/cms/uploadParse';

export const runtime = 'nodejs';

const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_PDF = 25 * 1024 * 1024;

export async function POST(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'invalid_form', message: 'Не вдалося прочитати файл. Спробуйте менший розмір.' },
      { status: 413 },
    );
  }

  const files = collectUploadFiles(form);
  if (!files.length) {
    return NextResponse.json({ ok: false, error: 'no_files' }, { status: 400 });
  }

  const uploadsDir = getUploadsDir();
  const urls: string[] = [];
  const saved: { filename: string; url: string }[] = [];

  for (const file of files.slice(0, 12)) {
    const raw = Buffer.from(await file.arrayBuffer());
    if (!raw.byteLength) {
      return NextResponse.json({ ok: false, error: 'empty_file' }, { status: 400 });
    }

    const mime = sniffImageMime(raw, file.name, file.type);
    const isPdf = mime === 'application/pdf';
    const isImage = isAllowedImageMime(mime);
    if (!isPdf && !isImage) {
      return NextResponse.json(
        {
          ok: false,
          error: 'unsupported_type',
          mime,
          message: 'Підтримуються JPG, PNG, WEBP, GIF або PDF. HEIC/HEIF не приймаються.',
        },
        { status: 400 },
      );
    }

    const max = isPdf ? MAX_PDF : MAX_IMAGE;
    if (file.size > max) {
      return NextResponse.json({ ok: false, error: 'file_too_large' }, { status: 400 });
    }

    let buffer: Buffer = raw;
    let ext = path.extname(file.name).toLowerCase() || '.bin';

    if (isImage) {
      const optimized = await optimizeUploadedImage(raw, mime);
      buffer = optimized.buffer;
      ext = optimized.ext;
    } else {
      ext = '.pdf';
    }

    const filename = `${uid(isPdf ? 'doc' : 'img')}${ext}`;
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);
    const url = publicMediaUrl(filename);
    urls.push(url);
    saved.push({ filename, url });
  }

  maintainCmsDatabase();

  return NextResponse.json({
    ok: true,
    url: urls[0],
    urls,
    files: saved,
  });
}

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  const { listUploadFiles } = await import('@/lib/cms/store');
  const files = listUploadFiles().map((name) => ({
    name,
    filename: name,
    url: publicMediaUrl(name),
    size: fs.statSync(path.join(getUploadsDir(), name)).size,
  }));

  return NextResponse.json({ ok: true, files });
}

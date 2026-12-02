import { readDb } from '@/lib/cms/store';
import type { EcoRole } from './types';

function parseEmailList(raw: string | undefined | null) {
  return String(raw || '')
    .split(/[,;\n]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

/** Role auto-promotion lists live in CMS settings (admin → Налаштування). Env is a legacy fallback. */
export function roleFromEmail(email: string): EcoRole | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;

  let adminEmails: string[] = [];
  let teacherEmails: string[] = [];

  try {
    const settings = readDb().settings;
    adminEmails = parseEmailList(settings.ecoAdminEmails);
    teacherEmails = parseEmailList(settings.ecoTeacherEmails);
  } catch {
    /* CMS unavailable — fall through to env */
  }

  if (!adminEmails.length) {
    adminEmails = parseEmailList(process.env.ECO_ADMIN_EMAILS);
  }
  if (!teacherEmails.length) {
    teacherEmails = parseEmailList(process.env.ECO_TEACHER_EMAILS);
  }

  if (adminEmails.includes(normalized)) return 'admin';
  if (teacherEmails.includes(normalized)) return 'teacher';
  return null;
}

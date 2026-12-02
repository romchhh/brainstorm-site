import { compare, hash } from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';

const ROUNDS = 12;

export async function hashPassword(password: string) {
  return hash(password, ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string) {
  if (!passwordHash) return false;
  return compare(password, passwordHash);
}

export function createRawToken() {
  return randomBytes(32).toString('hex');
}

export function hashToken(raw: string) {
  return createHash('sha256').update(raw).digest('hex');
}

export function isStrongPassword(password: string) {
  return password.length >= 8;
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

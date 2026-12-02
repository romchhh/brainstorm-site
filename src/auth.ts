import NextAuth from 'next-auth';
import { customFetch } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { ecoUid, findUserByEmail, findUserByGoogleId, findUserById, upsertEcoUser } from '@/lib/eco/db';
import { isValidEmail, normalizeEmail, verifyPassword } from '@/lib/eco/password';
import { roleFromEmail } from '@/lib/eco/roles';
import type { EcoRole, EcoUser } from '@/lib/eco/types';

/** Must match Google Cloud Console authorized redirect URI. */
function googleRedirectUri() {
  if (process.env.GOOGLE_REDIRECT_URI) {
    return process.env.GOOGLE_REDIRECT_URI.replace(/\/$/, '');
  }
  const base = (
    process.env.AUTH_URL ||
    process.env.NEXTAUTH_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://brainstorm.ngo'
  ).replace(/\/$/, '');
  return `${base}/api/v1/auth/google/callback`;
}

function googleFetch(...args: Parameters<typeof fetch>): ReturnType<typeof fetch> {
  const [input, init] = args;
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (url.includes('oauth2.googleapis.com/token') && init) {
    const redirectUri = googleRedirectUri();
    if (init.body instanceof URLSearchParams) {
      init.body.set('redirect_uri', redirectUri);
    } else if (typeof init.body === 'string' && init.body.includes('redirect_uri=')) {
      init.body = init.body.replace(/redirect_uri=[^&]*/g, `redirect_uri=${encodeURIComponent(redirectUri)}`);
    }
  }
  return fetch(input, init);
}

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      ecoId: string;
      role: EcoRole;
      schoolId: string;
      className: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

type EcoJWT = {
  ecoId?: string;
  role?: EcoRole;
  schoolId?: string;
  className?: string;
  name?: string;
  picture?: string;
  sub?: string;
};

function isCustomAvatar(url: string) {
  return Boolean(url && (url.startsWith('/api/media/') || url.startsWith('/media/')));
}

function pickAvatar(existing: string, googlePicture?: string | null) {
  if (isCustomAvatar(existing)) return existing;
  return googlePicture || existing || '';
}

function ensureGoogleUser(profile: {
  sub?: string | null;
  email?: string | null;
  name?: string | null;
  picture?: string | null;
}): EcoUser {
  const googleId = profile.sub || '';
  const email = normalizeEmail(profile.email || '');
  const now = new Date().toISOString();
  const roleFromEnv = roleFromEmail(email);

  const byGoogle = findUserByGoogleId(googleId);
  if (byGoogle) {
    const updated: EcoUser = {
      ...byGoogle,
      email: email || byGoogle.email,
      name: profile.name || byGoogle.name,
      image: pickAvatar(byGoogle.image, profile.picture),
      role: roleFromEnv || byGoogle.role,
      emailVerified: true,
      updatedAt: now,
    };
    upsertEcoUser(updated);
    return updated;
  }

  const byEmail = email ? findUserByEmail(email) : undefined;
  if (byEmail) {
    const updated: EcoUser = {
      ...byEmail,
      googleId,
      email: email || byEmail.email,
      name: profile.name || byEmail.name,
      image: pickAvatar(byEmail.image, profile.picture),
      role: roleFromEnv || byEmail.role,
      emailVerified: true,
      updatedAt: now,
    };
    upsertEcoUser(updated);
    return updated;
  }

  const id = ecoUid('user');
  const created: EcoUser = {
    id,
    googleId,
    email,
    name: profile.name || email.split('@')[0] || 'Учасник',
    image: profile.picture || '',
    role: roleFromEnv || 'student',
    schoolId: 'school-volyn-open',
    className: '',
    passwordHash: '',
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  };
  upsertEcoUser(created);
  return created;
}

function attachEcoClaims(ecoToken: EcoJWT & Record<string, unknown>, user: EcoUser) {
  ecoToken.ecoId = user.id;
  ecoToken.role = user.role;
  ecoToken.schoolId = user.schoolId;
  ecoToken.className = user.className;
  ecoToken.name = user.name;
  ecoToken.picture = user.image || '';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      authorization: {
        params: {
          prompt: 'select_account',
          redirect_uri: googleRedirectUri(),
        },
      },
      [customFetch]: googleFetch,
    }),
    Credentials({
      id: 'credentials',
      name: 'Email',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = normalizeEmail(String(credentials?.email || ''));
        const password = String(credentials?.password || '');
        if (!isValidEmail(email) || !password) return null;

        const user = findUserByEmail(email);
        if (!user?.passwordHash) return null;
        if (!user.emailVerified) {
          throw new Error('EMAIL_NOT_VERIFIED');
        }
        const ok = await verifyPassword(password, user.passwordHash);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image || null,
        };
      },
    }),
  ],
  session: { strategy: 'jwt' },
  trustHost: true,
  pages: {
    signIn: '/ecomonitoring/login/',
    error: '/ecomonitoring/login/',
  },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider === 'credentials') return true;
      if (account?.provider !== 'google') return false;
      if (!profile?.email || !profile.sub) return false;
      try {
        ensureGoogleUser({
          sub: profile.sub,
          email: profile.email,
          name: profile.name,
          picture: typeof profile.picture === 'string' ? profile.picture : undefined,
        });
        return true;
      } catch {
        return false;
      }
    },
    async jwt({ token, account, profile, user }) {
      const ecoToken = token as typeof token & EcoJWT;

      if (account?.provider === 'google' && profile?.sub) {
        const ecoUser = ensureGoogleUser({
          sub: profile.sub,
          email: profile.email,
          name: profile.name,
          picture: typeof profile.picture === 'string' ? profile.picture : undefined,
        });
        attachEcoClaims(ecoToken, ecoUser);
        return ecoToken;
      }

      if (account?.provider === 'credentials' && user?.id) {
        const ecoUser = findUserById(user.id);
        if (ecoUser) attachEcoClaims(ecoToken, ecoUser);
        return ecoToken;
      }

      if (ecoToken.ecoId) {
        const byId = findUserById(String(ecoToken.ecoId));
        if (byId) {
          attachEcoClaims(ecoToken, byId);
          return ecoToken;
        }
      }

      if (ecoToken.sub) {
        const byGoogle = findUserByGoogleId(String(ecoToken.sub));
        if (byGoogle) {
          attachEcoClaims(ecoToken, byGoogle);
          return ecoToken;
        }
        const byId = findUserById(String(ecoToken.sub));
        if (byId) attachEcoClaims(ecoToken, byId);
      }

      return ecoToken;
    },
    async session({ session, token }) {
      const ecoToken = token as typeof token & EcoJWT;
      if (session.user) {
        session.user.id = String(ecoToken.ecoId || '');
        session.user.ecoId = String(ecoToken.ecoId || '');
        session.user.role = ecoToken.role || 'student';
        session.user.schoolId = String(ecoToken.schoolId || '');
        session.user.className = String(ecoToken.className || '');
        if (ecoToken.name) session.user.name = ecoToken.name;
        session.user.image = ecoToken.picture || session.user.image || null;
      }
      return session;
    },
  },
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
});

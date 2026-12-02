'use client';

import Link from 'next/link';
import { FormEvent, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { credentialsLogin } from '@/lib/eco/loginAction';
import { IconEye, IconEyeOff } from './EcoIcons';
import GoogleIcon from './GoogleIcon';
import styles from './eco.module.css';

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  required,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  required?: boolean;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.passwordWrap}>
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required={required}
          placeholder={placeholder}
          minLength={8}
        />
        <button
          type="button"
          className={styles.passwordToggle}
          onClick={() => setShow((v) => !v)}
          title={show ? 'Сховати пароль' : 'Показати пароль'}
          aria-label={show ? 'Сховати пароль' : 'Показати пароль'}
        >
          {show ? <IconEyeOff size={18} /> : <IconEye size={18} />}
        </button>
      </div>
    </div>
  );
}

/** Google button — pass a server action from the page */
export function GoogleAuthButton({
  action,
  label = 'Увійти з Google',
}: {
  action: () => Promise<void>;
  label?: string;
}) {
  return (
    <form action={action}>
      <button type="submit" className={styles.googleBtn}>
        <GoogleIcon className={styles.googleIcon} />
        {label}
      </button>
    </form>
  );
}

export function LoginForm({
  initialEmail = '',
  notice,
}: {
  initialEmail?: string;
  notice?: 'verified' | 'reset' | 'registered' | null;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [resendOk, setResendOk] = useState(false);

  const banner = useMemo(() => {
    if (notice === 'verified') return { tone: 'ok' as const, text: 'Email підтверджено. Тепер можна увійти.' };
    if (notice === 'reset') return { tone: 'ok' as const, text: 'Пароль оновлено. Увійдіть з новим паролем.' };
    if (notice === 'registered')
      return {
        tone: 'warn' as const,
        text: 'Перевірте пошту й підтвердіть email — після цього вхід відкриється.',
      };
    return null;
  }, [notice]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setResendOk(false);
    try {
      const result = await credentialsLogin(email, password);
      if (!result.ok) {
        setError(result.error === 'not_verified' ? 'not_verified' : 'invalid');
        setBusy(false);
      }
      // success redirects via server action throw
    } catch (err) {
      setBusy(false);
      throw err;
    }
  }

  async function resend() {
    setBusy(true);
    try {
      const res = await fetch('/api/eco/auth/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.ok) setResendOk(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {banner ? (
        <div
          className={`${styles.authBanner} ${
            banner.tone === 'ok' ? styles.authBannerOk : styles.authBannerWarn
          }`}
        >
          {banner.text}
        </div>
      ) : null}

      <form className={styles.authForm} onSubmit={onSubmit}>
        <div className={styles.field}>
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@school.edu.ua"
          />
        </div>
        <PasswordField
          id="login-password"
          label="Пароль"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          required
        />
        <div style={{ textAlign: 'right', marginTop: -4 }}>
          <Link href="/ecomonitoring/forgot-password/" style={{ fontSize: 13, fontWeight: 700 }}>
            Забули пароль?
          </Link>
        </div>
        <button type="submit" className={`ui-btn ui-btn--primary ${styles.authSubmit}`} disabled={busy}>
          {busy ? 'Вхід…' : 'Увійти'}
        </button>
      </form>

      {error === 'invalid' ? (
        <p className={styles.error} style={{ marginTop: 12 }}>
          Невірний email або пароль.
        </p>
      ) : null}
      {error === 'not_verified' ? (
        <div className={`${styles.authBanner} ${styles.authBannerWarn}`} style={{ marginTop: 12 }}>
          Підтвердіть email перед входом.
          <div className={styles.actions} style={{ marginTop: 8 }}>
            <button type="button" className="ui-btn ui-btn--outline" onClick={() => void resend()} disabled={busy}>
              Надіслати лист ще раз
            </button>
          </div>
          {resendOk ? <p className={styles.ok}>Лист надіслано.</p> : null}
        </div>
      ) : null}
    </>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== password2) {
      setError('mismatch');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/eco/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'failed');
        return;
      }
      router.push('/ecomonitoring/login/?notice=registered');
      router.refresh();
    } catch {
      setError('failed');
    } finally {
      setBusy(false);
    }
  }

  const errorText =
    error === 'mismatch'
      ? 'Паролі не збігаються'
      : error === 'weak_password'
        ? 'Пароль має бути щонайменше 8 символів'
        : error === 'email_taken'
          ? 'Цей email уже зареєстрований — увійдіть або скиньте пароль'
          : error === 'use_google'
            ? 'Цей email уже через Google — увійдіть кнопкою Google'
            : error === 'invalid_email'
              ? 'Некоректний email'
              : error === 'email_failed'
                ? 'Акаунт створено, але лист не надіслався. Спробуйте «Надіслати ще раз» на сторінці входу.'
                : error
                  ? 'Не вдалося зареєструватись. Спробуйте ще раз.'
                  : '';

  return (
    <>
      <form className={styles.authForm} onSubmit={onSubmit}>
        <div className={styles.field}>
          <label htmlFor="reg-name">Імʼя</label>
          <input
            id="reg-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
            placeholder="Як до вас звертатись"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="reg-email">Email</label>
          <input
            id="reg-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
            placeholder="name@school.edu.ua"
          />
        </div>
        <PasswordField
          id="reg-password"
          label="Пароль"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          required
          placeholder="мінімум 8 символів"
        />
        <PasswordField
          id="reg-password2"
          label="Повторіть пароль"
          value={password2}
          onChange={setPassword2}
          autoComplete="new-password"
          required
        />
        <button type="submit" className={`ui-btn ui-btn--primary ${styles.authSubmit}`} disabled={busy}>
          {busy ? 'Створення…' : 'Зареєструватись'}
        </button>
      </form>
      {errorText ? (
        <p className={styles.error} style={{ marginTop: 12 }}>
          {errorText}
        </p>
      ) : null}
    </>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await fetch('/api/eco/auth/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      setDone(true);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className={`${styles.authBanner} ${styles.authBannerOk}`}>
        Якщо акаунт існує — ми надіслали лист зі посиланням для скидання пароля. Перевірте також «Спам».
      </div>
    );
  }

  return (
    <form className={styles.authForm} onSubmit={onSubmit}>
      <div className={styles.field}>
        <label htmlFor="forgot-email">Email</label>
        <input
          id="forgot-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          placeholder="name@school.edu.ua"
        />
      </div>
      <button type="submit" className={`ui-btn ui-btn--primary ${styles.authSubmit}`} disabled={busy}>
        {busy ? 'Надсилаємо…' : 'Надіслати посилання'}
      </button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== password2) {
      setError('mismatch');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/eco/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'failed');
        return;
      }
      router.push('/ecomonitoring/login/?notice=reset');
      router.refresh();
    } catch {
      setError('failed');
    } finally {
      setBusy(false);
    }
  }

  const errorText =
    error === 'mismatch'
      ? 'Паролі не збігаються'
      : error === 'weak_password'
        ? 'Пароль має бути щонайменше 8 символів'
        : error === 'expired_token'
          ? 'Посилання прострочене — запросіть нове'
          : error === 'invalid_token'
            ? 'Посилання недійсне'
            : error
              ? 'Не вдалося змінити пароль'
              : '';

  if (!token) {
    return (
      <div className={`${styles.authBanner} ${styles.authBannerError}`}>
        Немає токена скидання. Запросіть нове посилання.
      </div>
    );
  }

  return (
    <>
      <form className={styles.authForm} onSubmit={onSubmit}>
        <PasswordField
          id="reset-password"
          label="Новий пароль"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          required
          placeholder="мінімум 8 символів"
        />
        <PasswordField
          id="reset-password2"
          label="Повторіть пароль"
          value={password2}
          onChange={setPassword2}
          autoComplete="new-password"
          required
        />
        <button type="submit" className={`ui-btn ui-btn--primary ${styles.authSubmit}`} disabled={busy}>
          {busy ? 'Збереження…' : 'Зберегти пароль'}
        </button>
      </form>
      {errorText ? (
        <p className={styles.error} style={{ marginTop: 12 }}>
          {errorText}
        </p>
      ) : null}
    </>
  );
}

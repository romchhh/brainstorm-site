import { Resend } from 'resend';

function siteBaseUrl() {
  return (
    process.env.AUTH_URL ||
    process.env.NEXTAUTH_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://brainstorm.ngo'
  ).replace(/\/$/, '');
}

function fromAddress() {
  return (
    process.env.ECO_EMAIL_FROM ||
    process.env.EMAIL_FROM ||
    process.env.RESEND_FROM ||
    'Eco Brainstorm <onboarding@resend.dev>'
  );
}

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

async function sendMail(opts: { to: string; subject: string; html: string; text: string }) {
  const resend = getResend();
  if (!resend) {
    console.info('[eco-mail:dev]', opts.subject, opts.to, opts.text);
    return { ok: true as const, mocked: true };
  }
  const result = await resend.emails.send({
    from: fromAddress(),
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
  });
  if (result.error) {
    console.error('[eco-mail]', result.error);
    throw new Error('email_failed');
  }
  return { ok: true as const, mocked: false };
}

function layout(title: string, bodyHtml: string) {
  return `<!doctype html>
<html lang="uk">
<body style="margin:0;padding:0;background:#f4f7f2;font-family:Arial,Helvetica,sans-serif;color:#111">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:560px;background:#fff;border:3px solid #111;border-radius:24px;padding:28px">
        <tr><td>
          <div style="display:inline-block;background:#b8f0c8;border:2px solid #111;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase">Eco · Brainstorm</div>
          <h1 style="font-size:24px;line-height:1.2;margin:18px 0 12px">${title}</h1>
          ${bodyHtml}
          <p style="margin:24px 0 0;font-size:12px;color:#666">Якщо ви не створювали акаунт — просто проігноруйте цей лист.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function sendVerificationEmail(to: string, rawToken: string, name: string) {
  const url = `${siteBaseUrl()}/ecomonitoring/verify-email/?token=${encodeURIComponent(rawToken)}`;
  const subject = 'Підтвердіть email — Екомоніторинг Brainstorm';
  const text = `Привіт, ${name}!\n\nПідтвердіть email: ${url}\n\nПосилання дійсне 24 години.`;
  const html = layout(
    'Підтвердіть email',
    `<p style="font-size:16px;line-height:1.5">Привіт, <strong>${name}</strong>! Натисніть кнопку, щоб активувати кабінет екомоніторингу.</p>
     <p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:14px 22px;border-radius:999px;font-weight:700">Підтвердити email</a></p>
     <p style="font-size:13px;color:#555;word-break:break-all">${url}</p>`,
  );
  return sendMail({ to, subject, html, text });
}

export async function sendPasswordResetEmail(to: string, rawToken: string, name: string) {
  const url = `${siteBaseUrl()}/ecomonitoring/reset-password/?token=${encodeURIComponent(rawToken)}`;
  const subject = 'Скидання пароля — Екомоніторинг Brainstorm';
  const text = `Привіт, ${name}!\n\nСкинути пароль: ${url}\n\nПосилання дійсне 1 годину.`;
  const html = layout(
    'Скидання пароля',
    `<p style="font-size:16px;line-height:1.5">Привіт, <strong>${name}</strong>! Натисніть кнопку, щоб задати новий пароль.</p>
     <p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:14px 22px;border-radius:999px;font-weight:700">Новий пароль</a></p>
     <p style="font-size:13px;color:#555;word-break:break-all">${url}</p>`,
  );
  return sendMail({ to, subject, html, text });
}

export { siteBaseUrl };

import nodemailer from 'nodemailer';

export const getPasswordResetMailConfig = (env = process.env) => {
  const port = Number(env.SMTP_PORT || 587);

  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.SMTP_FROM
      || !Number.isInteger(port) || port < 1 || port > 65535) {
    return null;
  }

  try {
    const frontendUrl = new URL(env.FRONTEND_URL);
    if (frontendUrl.protocol !== 'https:') return null;

    return {
      host: env.SMTP_HOST,
      port,
      user: env.SMTP_USER,
      password: env.SMTP_PASSWORD,
      from: env.SMTP_FROM,
      frontendUrl,
    };
  } catch {
    return null;
  }
};

export const buildPasswordResetUrl = (frontendUrl, token) => {
  const url = new URL('/reset', frontendUrl);
  url.searchParams.set('token', token);
  return url.toString();
};

export const sendPasswordResetEmail = async (to, resetUrl, config) => {
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    requireTLS: config.port !== 465,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 10000,
    socketTimeout: 10000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  try {
    const info = await transport.sendMail({
      from: config.from,
      to,
      subject: 'Reset your Readers Haven password',
      text: `Use this link to reset your Readers Haven password. It expires in one hour.\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    });

    if (!info.accepted?.length || info.rejected?.length) {
      throw new Error('Password reset email was rejected');
    }
  } finally {
    transport.close();
  }
};

import nodemailer from 'nodemailer';
import { getPasswordResetMailConfig, buildPasswordResetUrl, sendPasswordResetEmail } from '../utils/passwordResetMail.js';

const validEnv = {
  SMTP_HOST: 'smtp.example.com',
  SMTP_PORT: '587',
  SMTP_USER: 'reader',
  SMTP_PASSWORD: 'private-password',
  SMTP_FROM: 'Readers Haven <no-reply@example.com>',
  FRONTEND_URL: 'https://readers.example.com',
};

afterEach(() => jest.restoreAllMocks());

test('production mail configuration requires credentials and an HTTPS reset destination', () => {
  expect(getPasswordResetMailConfig(validEnv)).toMatchObject({ port: 587, host: 'smtp.example.com' });
  expect(getPasswordResetMailConfig({ ...validEnv, FRONTEND_URL: 'http://localhost:32173' })).toBeNull();
  expect(getPasswordResetMailConfig({ ...validEnv, SMTP_PASSWORD: '' })).toBeNull();
  expect(getPasswordResetMailConfig({ ...validEnv, SMTP_PORT: 'invalid' })).toBeNull();
});

test('reset URL contains the token only in its query string', () => {
  const url = buildPasswordResetUrl(new URL(validEnv.FRONTEND_URL), 'abc123');
  expect(url).toBe('https://readers.example.com/reset?token=abc123');
});

test('reset email uses encrypted SMTP and plain text', async () => {
  const sendMail = jest.fn().mockResolvedValue({ accepted: ['reader@example.com'], rejected: [] });
  const close = jest.fn();
  const createTransport = jest.spyOn(nodemailer, 'createTransport').mockReturnValue({ sendMail, close });
  const config = getPasswordResetMailConfig(validEnv);

  await sendPasswordResetEmail('reader@example.com', 'https://readers.example.com/reset?token=abc123', config);

  expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({
    secure: false,
    requireTLS: true,
    auth: { user: 'reader', pass: 'private-password' },
  }));
  expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
    to: 'reader@example.com',
    text: expect.stringContaining('https://readers.example.com/reset?token=abc123'),
  }));
  expect(sendMail.mock.calls[0][0]).not.toHaveProperty('html');
  expect(close).toHaveBeenCalled();
});

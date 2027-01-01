import crypto from 'crypto';
import User from '../models/User.js';
import { forgotPassword, resetPassword } from '../controllers/authController.js';
import { getPasswordResetMailConfig, buildPasswordResetUrl, sendPasswordResetEmail } from '../utils/passwordResetMail.js';

jest.mock('../utils/passwordResetMail.js', () => ({
  getPasswordResetMailConfig: jest.fn(),
  buildPasswordResetUrl: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
}));

const makeResponse = () => ({
  status: jest.fn().mockReturnThis(),
  json: jest.fn().mockReturnThis(),
  getHeader: jest.fn(),
  cookie: jest.fn().mockReturnThis(),
});

const originalNodeEnv = process.env.NODE_ENV;

beforeEach(() => {
  process.env.NODE_ENV = 'production';
  getPasswordResetMailConfig.mockReturnValue({ frontendUrl: new URL('https://readers.example.com') });
  buildPasswordResetUrl.mockImplementation((_base, token) => `https://readers.example.com/reset?token=${token}`);
  sendPasswordResetEmail.mockResolvedValue(undefined);
});

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test('production sends a reset link without returning or storing the raw token', async () => {
  const user = { _id: 'user-id', email: 'reader@example.com', save: jest.fn().mockResolvedValue(undefined) };
  jest.spyOn(User, 'findOne').mockResolvedValue(user);
  const res = makeResponse();

  await forgotPassword({ body: { email: user.email } }, res);

  const resetUrl = sendPasswordResetEmail.mock.calls[0][1];
  const rawToken = new URL(resetUrl).searchParams.get('token');
  expect(rawToken).toMatch(/^[a-f0-9]{64}$/);
  expect(user.resetPasswordToken).toBe(crypto.createHash('sha256').update(rawToken).digest('hex'));
  expect(user.resetPasswordToken).not.toBe(rawToken);
  expect(user.save).toHaveBeenCalledTimes(1);
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json.mock.calls[0][0].data).toBeNull();
});

test('mail failure removes the unused token and keeps the response generic', async () => {
  const user = { _id: 'user-id', email: 'reader@example.com', save: jest.fn().mockResolvedValue(undefined) };
  jest.spyOn(User, 'findOne').mockResolvedValue(user);
  const updateOne = jest.spyOn(User, 'updateOne').mockResolvedValue({ acknowledged: true });
  jest.spyOn(console, 'error').mockImplementation(() => {});
  sendPasswordResetEmail.mockRejectedValue(new Error('SMTP unavailable'));
  const res = makeResponse();

  await forgotPassword({ body: { email: user.email } }, res);

  expect(updateOne).toHaveBeenCalledWith(
    { _id: user._id, resetPasswordToken: user.resetPasswordToken },
    { $unset: { resetPasswordToken: '', resetPasswordExpires: '' } }
  );
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.json.mock.calls[0][0].data).toBeNull();
});

test('reset uses the stored hash and clears it after a successful password change', async () => {
  const rawToken = 'a'.repeat(64);
  const user = { id: 'user-id', name: 'Reader', save: jest.fn().mockResolvedValue(undefined) };
  const findOne = jest.spyOn(User, 'findOne').mockResolvedValue(user);
  const res = makeResponse();

  await resetPassword({ body: { token: rawToken, password: 'long-enough-password' } }, res);

  expect(findOne).toHaveBeenCalledWith(expect.objectContaining({
    resetPasswordToken: crypto.createHash('sha256').update(rawToken).digest('hex'),
  }));
  expect(user.resetPasswordToken).toBeUndefined();
  expect(user.resetPasswordExpires).toBeUndefined();
  expect(user.save).toHaveBeenCalledTimes(1);
  expect(res.status).toHaveBeenCalledWith(200);
});

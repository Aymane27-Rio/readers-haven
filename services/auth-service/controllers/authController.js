import User from "../models/User.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { ok, created, error as sendError, unauthorized, badRequest } from "../utils/response.js";
import { getPasswordResetMailConfig, buildPasswordResetUrl, sendPasswordResetEmail } from "../utils/passwordResetMail.js";

const fallbackSecret = process.env.NODE_ENV === 'production' ? null : 'dev-secret';
const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'test-secret' : fallbackSecret);
// Treat localhost FRONTEND_URL as non-production for cookie security and dev helpers
const isProd = process.env.NODE_ENV === 'production' && !(process.env.FRONTEND_URL || '').includes('localhost');

const generateToken = (id) => {
  if (!JWT_SECRET) {
    throw new Error('JWT secret not configured');
  }

  return jwt.sign({ id }, JWT_SECRET, { expiresIn: "7d" });
};

const setSessionCookie = (res, token, { remember = true } = {}) => {
  const baseOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
  };

  if (remember) {
    return res.cookie("rh_session", token, {
      ...baseOptions,
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    });
  }

  return res.cookie("rh_session", token, baseOptions);
};

export const csrf = (req, res) => {
  const token = crypto.randomBytes(32).toString("hex");
  res.cookie("rh_csrf", token, {
    httpOnly: false,
    secure: isProd,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 12, // 12 hours
  });
  return ok(res, { csrfToken: token }, "CSRF token issued");
};

const sendAuthResponse = (res, user, { created: isCreated, message, remember = true }) => {
  const token = generateToken(user.id);
  setSessionCookie(res, token, { remember });

  const payload = {
    _id: user.id,
    name: user.name,
    email: user.email,
    token, // kept for now for backward compatibility with frontend
  };

  return isCreated ? created(res, payload, message) : ok(res, payload, message);
};

// @desc Start password reset (request email)
// @route POST /api/auth/forgot
export const forgotPassword = async (req, res) => {
  const isDevelopment = ['development', 'test'].includes(process.env.NODE_ENV);
  const mailConfig = isDevelopment ? null : getPasswordResetMailConfig();
  if (!isDevelopment && !mailConfig) {
    return sendError(res, 503, 'Password reset is temporarily unavailable.', 'PASSWORD_RESET_UNAVAILABLE');
  }

  const { email } = req.body || {};
  if (typeof email !== 'string' || !email.trim()) return badRequest(res, 'Email is required');

  try {
    const user = await User.findOne({ email: email.trim() });
    if (!user) return ok(res, null, "If that email exists, a reset link has been sent.");

    const resetToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordToken = tokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    if (isDevelopment) {
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset?token=${resetToken}`;
      return ok(res, { resetUrl, resetToken }, "Development reset link generated.");
    }

    try {
      const resetUrl = buildPasswordResetUrl(mailConfig.frontendUrl, resetToken);
      await sendPasswordResetEmail(user.email, resetUrl, mailConfig);
    } catch (error) {
      console.error('Password reset email failed', { name: error.name, code: error.code });
      await User.updateOne(
        { _id: user._id, resetPasswordToken: tokenHash },
        { $unset: { resetPasswordToken: '', resetPasswordExpires: '' } }
      ).catch(() => {});
    }

    return ok(res, null, "If that email exists, a reset link has been sent.");
  } catch (error) {
    console.error('Password reset request failed', { name: error.name, code: error.code });
    return sendError(res, 500, 'Internal Server Error');
  }
};

// @desc Complete password reset
// @route POST /api/auth/reset
export const resetPassword = async (req, res) => {
  const { token, password } = req.body || {};
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    return badRequest(res, "Invalid or expired reset token");
  }
  if (typeof password !== 'string' || password.length < 6) {
    return badRequest(res, 'Password must be at least 6 characters');
  }

  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({ resetPasswordToken: tokenHash, resetPasswordExpires: { $gt: new Date() } });
    if (!user) return badRequest(res, "Invalid or expired reset token");

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    const newToken = generateToken(user.id);
    setSessionCookie(res, newToken);

    return ok(res, { token: newToken, name: user.name }, "Password has been reset");
  } catch (error) {
    console.error('Password reset failed', { name: error.name, code: error.code });
    return sendError(res, 500, 'Internal Server Error');
  }
};

// @desc Register new user
// @route POST /api/auth/register
export const registerUser = async (req, res) => {
  const { name, email, password, recaptchaToken } = req.body;

  try {
    const isProduction = process.env.NODE_ENV === "production";
    const hasRecaptchaSecret = Boolean(process.env.RECAPTCHA_SECRET);
    const canSkipRecaptcha = !isProduction && (
      recaptchaToken === "DEV_BYPASS" ||
      process.env.RECAPTCHA_BYPASS === "true" ||
      !hasRecaptchaSecret
    );

    if (isProduction && !hasRecaptchaSecret) {
      return sendError(res, 503, "Registration is temporarily unavailable.");
    }

    if (!canSkipRecaptcha) {
      if (!recaptchaToken) {
        return badRequest(res, "reCAPTCHA required");
      }

      try {
        const doFetch = typeof fetch === "function" ? fetch : (await import("node-fetch")).default;
        const params = new URLSearchParams();
        params.append("secret", process.env.RECAPTCHA_SECRET);
        params.append("response", recaptchaToken);
        const response = await doFetch("https://www.google.com/recaptcha/api/siteverify", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: params,
        });
        const data = await response.json();

        if (!data.success) {
          console.warn("[reCAPTCHA] verification failed:", data["error-codes"] || "unknown");
          return badRequest(res, "reCAPTCHA verification failed");
        }
      } catch (error) {
        console.error("[reCAPTCHA] verification error:", error?.message || error);
        return sendError(res, 500, "reCAPTCHA verification error");
      }
    } else if (recaptchaToken === "DEV_BYPASS") {
      console.log("[reCAPTCHA] development bypass accepted.");
    }

    const userExists = await User.findOne({ email });
    if (userExists)
      return badRequest(res, "User already exists");

    const user = await User.create({ name, email, password });
    return sendAuthResponse(res, user, { created: true, message: 'User registered' });
  } catch (error) {
    return sendError(res, 500, error.message || 'Internal Server Error');
  }
};

export const logout = (req, res) => {
  res.clearCookie("rh_session", {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
  });
  return ok(res, null, "Logged out");
};

// @desc Login user
// @route POST /api/auth/login
export const loginUser = async (req, res) => {
  const { email, password, remember } = req.body;

  const rememberBool =
    remember === true ||
    remember === "true" ||
    remember === 1 ||
    remember === "1";

  try {
    const user = await User.findOne({ email });
    if (user && (await user.matchPassword(password))) {
      return sendAuthResponse(res, user, { created: false, message: 'Login success', remember: rememberBool });
    } else {
      return unauthorized(res, "Invalid email or password");
    }
  } catch (error) {
    return sendError(res, 500, error.message || 'Internal Server Error');
  }
};

// @desc Get current authenticated user from JWT (supports cookie-based session)
// @route GET /api/auth/me
export const me = async (req, res) => {
  if (!req.user) {
    return unauthorized(res, "Not authenticated");
  }

  // Refresh token + cookie to extend session
  const token = generateToken(req.user.id);
  setSessionCookie(res, token);

  return ok(res, {
    _id: req.user.id,
    name: req.user.name,
    email: req.user.email,
    token,
  }, "Auth session");
};

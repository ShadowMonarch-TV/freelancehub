const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const env = require('../config/env');

const setRefreshCookie = (res, refreshToken) => {
  res.cookie('fh_refresh_token', refreshToken, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
};

const clearRefreshCookie = (res) => {
  res.clearCookie('fh_refresh_token', { path: '/' });
};

const register = asyncHandler(async (req, res) => {
  const data = await authService.register(req.body);
  setRefreshCookie(res, data.refreshToken);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account registered successfully',
    data,
  });
});

const login = asyncHandler(async (req, res) => {
  const data = await authService.login(req.body);
  setRefreshCookie(res, data.refreshToken);
  return sendSuccess(res, {
    message: 'Login successful',
    data,
  });
});

const refresh = asyncHandler(async (req, res) => {
  const token = req.body.refreshToken || req.cookies?.fh_refresh_token;
  const data = await authService.refresh(token);
  setRefreshCookie(res, data.refreshToken);
  return sendSuccess(res, {
    message: 'Token refreshed successfully',
    data,
  });
});

const logout = asyncHandler(async (req, res) => {
  const token = req.body?.refreshToken || req.cookies?.fh_refresh_token;
  await authService.logout(token);
  clearRefreshCookie(res);
  return sendSuccess(res, { message: 'Logged out successfully', data: null });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.forgotPassword(req.body.email);
  return sendSuccess(res, {
    message: 'If an account matches that email, password reset instructions have been generated.',
    data,
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const data = await authService.resetPassword(req.body);
  return sendSuccess(res, {
    message: 'Password reset successfully. Please sign in again.',
    data,
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  return sendSuccess(res, { message: 'Current user profile retrieved', data: user });
});

module.exports = { register, login, refresh, logout, forgotPassword, resetPassword, me };

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../prisma/client');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { hashToken, generateRandomToken, generateReferralCode, toSlug } = require('../utils/crypto');

const sanitizeUser = (user) => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  role: user.role,
  avatarUrl: user.avatarUrl,
  referralCode: user.referralCode,
  isEmailVerified: user.isEmailVerified,
  isActive: user.isActive,
  clientProfile: user.clientProfile || null,
  freelancerProfile: user.freelancerProfile || null,
  createdAt: user.createdAt,
});

const signAccessToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role, email: user.email }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });

const signRefreshToken = (user) =>
  jwt.sign({ sub: user.id, type: 'refresh' }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });

const getRefreshExpiryDate = () => {
  const days = 7;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
};

const issueTokenPair = async (user, tx = prisma) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  await tx.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: getRefreshExpiryDate(),
    },
  });

  return { accessToken, refreshToken };
};

const register = async (input) => {
  const email = input.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);
  const newReferralCode = generateReferralCode(input.firstName);

  let referrer = null;
  if (input.referralCode) {
    referrer = await prisma.user.findUnique({
      where: { referralCode: input.referralCode.toUpperCase() },
      select: { id: true, referralCode: true },
    });
  }

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        role: input.role,
        referralCode: newReferralCode,
        ...(input.role === 'CLIENT'
          ? {
              clientProfile: {
                create: { companyName: input.companyName || null },
              },
            }
          : {
              freelancerProfile: {
                create: {
                  headline: input.headline || null,
                  availability: { create: {} },
                },
              },
            }),
      },
      include: { clientProfile: true, freelancerProfile: true },
    });

    if (user.freelancerProfile) {
      const passportSlug = `${toSlug(`${user.firstName}-${user.lastName}`)}-${user.id.slice(0, 6)}`;
      await tx.passport.create({
        data: {
          freelancerId: user.freelancerProfile.id,
          slug: passportSlug,
          qrPayload: `/passport/${passportSlug}`,
        },
      });
    }

    if (referrer) {
      await tx.referral.create({
        data: {
          referrerId: referrer.id,
          referredUserId: user.id,
          referralCode: referrer.referralCode,
          status: 'REGISTERED',
        },
      });
    }

      const tokens = await issueTokenPair(user, tx);
      return { user, tokens };
    },
    { maxWait: 10000, timeout: 15000 }
  );

  return {
    user: sanitizeUser(result.user),
    ...result.tokens,
  };
};

const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { clientProfile: true, freelancerProfile: true },
  });

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const validPassword = await bcrypt.compare(password, user.passwordHash);
  if (!validPassword) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
    include: { clientProfile: true, freelancerProfile: true },
  });

  const tokens = await issueTokenPair(updatedUser);
  return {
    user: sanitizeUser(updatedUser),
    ...tokens,
  };
};

const refresh = async (refreshToken) => {
  if (!refreshToken) {
    throw new ApiError(401, 'Refresh token is required');
  }

  let payload;
  try {
    payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const tokenHash = hashToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new ApiError(401, 'Refresh token has been revoked or expired');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: { clientProfile: true, freelancerProfile: true },
  });

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account is unavailable');
  }

  const tokens = await prisma.$transaction(
    async (tx) => {
      await tx.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
      });
      return issueTokenPair(user, tx);
    },
    { maxWait: 10000, timeout: 15000 }
  );

  return {
    user: sanitizeUser(user),
    ...tokens,
  };
};

const logout = async (refreshToken) => {
  if (!refreshToken) return;
  const tokenHash = hashToken(refreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
};

const forgotPassword = async (email) => {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) {
    // Always return generic success to avoid email enumeration.
    return { requested: true };
  }

  const rawToken = generateRandomToken(32);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordResetToken: hashToken(rawToken),
      passwordResetExp: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  // In development only, callers can wire SMTP later; do not leak token in production.
  return {
    requested: true,
    ...(env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
  };
};

const resetPassword = async ({ token, newPassword }) => {
  const tokenHash = hashToken(token);
  const user = await prisma.user.findFirst({
    where: {
      passwordResetToken: tokenHash,
      passwordResetExp: { gt: new Date() },
    },
  });

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token');
  }

  const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResetToken: null,
        passwordResetExp: null,
      },
    });
    await tx.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  });

  return { reset: true };
};

const getMe = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      clientProfile: true,
      freelancerProfile: { include: { availability: true, passport: true } },
    },
  });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return sanitizeUser(user);
};

module.exports = { register, login, refresh, logout, forgotPassword, resetPassword, getMe };

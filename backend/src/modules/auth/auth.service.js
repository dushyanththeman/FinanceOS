const bcrypt = require('bcryptjs');
const { prisma } = require('../../config/db');
const { userPublicSelect } = require('../../middleware/auth');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../../utils/tokens');

const SALT_ROUNDS = 12;

function refreshExpiryDate() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d;
}

async function issueTokens(user) {
  const accessToken = signAccessToken({ sub: user.id });
  const refreshToken = signRefreshToken({ sub: user.id });
  const tokenHash = hashToken(refreshToken);
  await prisma.refreshToken.create({
    data: {
      token: tokenHash,
      userId: user.id,
      expiresAt: refreshExpiryDate(),
    },
  });
  return { accessToken, refreshToken };
}

async function register({ name, email, password }) {
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hash,
    },
    select: userPublicSelect,
  });
  const tokens = await issueTokens(user);
  return { user, ...tokens };
}

async function login({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
  });
  if (!user) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }
  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }
  if (!user.isActive) {
    const err = new Error('Account is inactive');
    err.statusCode = 403;
    throw err;
  }
  const safe = await prisma.user.findUnique({
    where: { id: user.id },
    select: userPublicSelect,
  });
  const tokens = await issueTokens(safe);
  return { user: safe, ...tokens };
}

async function refresh({ refreshToken }) {
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    const err = new Error('Invalid or expired refresh token');
    err.statusCode = 401;
    throw err;
  }
  const userId = decoded.sub;
  const tokenHash = hashToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { token: tokenHash },
    include: { user: true },
  });
  if (!stored || stored.userId !== userId) {
    const err = new Error('Invalid refresh token');
    err.statusCode = 401;
    throw err;
  }
  if (stored.expiresAt < new Date()) {
    await prisma.refreshToken.deleteMany({ where: { token: tokenHash } });
    const err = new Error('Refresh token expired');
    err.statusCode = 401;
    throw err;
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: userPublicSelect,
  });
  if (!user || !user.isActive) {
    const err = new Error('Unauthorized');
    err.statusCode = 401;
    throw err;
  }

  const newAccess = signAccessToken({ sub: user.id });
  const newRefresh = signRefreshToken({ sub: user.id });
  const newRefreshHash = hashToken(newRefresh);
  const expiresAt = refreshExpiryDate();

  await prisma.$transaction(async (tx) => {
    await tx.refreshToken.delete({ where: { id: stored.id } });
    await tx.refreshToken.create({
      data: {
        token: newRefreshHash,
        userId: user.id,
        expiresAt,
      },
    });
  });

  return {
    accessToken: newAccess,
    refreshToken: newRefresh,
  };
}

async function logout(userId, refreshToken) {
  const tokenHash = hashToken(refreshToken);
  const deleted = await prisma.refreshToken.deleteMany({
    where: {
      token: tokenHash,
      userId,
    },
  });
  return deleted.count > 0;
}

module.exports = {
  register,
  login,
  refresh,
  logout,
};

const { prisma } = require('../config/db');
const { verifyAccessToken } = require('../utils/tokens');

const userPublicSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: missing or invalid token',
      });
    }
    const token = authHeader.slice(7);
    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: invalid or expired token',
      });
    }
    const userId = decoded.sub || decoded.userId;
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: invalid token payload',
      });
    }
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: userPublicSelect,
    });
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: user not found',
      });
    }
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: account is inactive',
      });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  authenticate,
  userPublicSelect,
};

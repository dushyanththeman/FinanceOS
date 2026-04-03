const bcrypt = require('bcryptjs');
const { prisma } = require('../../config/db');
const { createAuditLog } = require('../../utils/audit');
const { userPublicSelect } = require('../../middleware/auth');
const { parsePagination, buildMeta } = require('../../utils/pagination');

const SALT_ROUNDS = 12;

async function listUsers(query) {
  const { page, limit, skip } = parsePagination(query);
  const role = query.role;
  const isActive =
    query.isActive === undefined || query.isActive === ''
      ? undefined
      : query.isActive === 'true' || query.isActive === true;

  const search = query.search ? String(query.search).trim() : '';

  const where = {
    ...(role ? { role } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [total, data] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: userPublicSelect,
    }),
  ]);

  return { data, pagination: buildMeta(total, page, limit) };
}

async function createUser(performedByUserId, body) {
  const hash = await bcrypt.hash(body.password, SALT_ROUNDS);
  const newUser = await prisma.user.create({
    data: {
      name: body.name,
      email: body.email,
      password: hash,
      role: body.role,
    },
    select: userPublicSelect,
  });
  await createAuditLog({
    userId: performedByUserId,
    action: 'USER_CREATED',
    entityType: 'User',
    entityId: newUser.id,
    metadata: { role: newUser.role, email: newUser.email },
  });
  return newUser;
}

async function getUserById(id) {
  return prisma.user.findUnique({
    where: { id },
    select: userPublicSelect,
  });
}

async function updateUser(id, body) {
  return prisma.user.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.email !== undefined ? { email: body.email } : {}),
    },
    select: userPublicSelect,
  });
}

async function updateRole(performedByUserId, targetUserId, role) {
  if (performedByUserId === targetUserId) {
    const err = new Error('Cannot modify your own admin account');
    err.statusCode = 400;
    throw err;
  }
  const user = await prisma.user.update({
    where: { id: targetUserId },
    data: { role },
    select: userPublicSelect,
  });
  await createAuditLog({
    userId: performedByUserId,
    action: 'USER_ROLE_CHANGED',
    entityType: 'User',
    entityId: targetUserId,
    metadata: { newRole: role },
  });
  return user;
}

async function updateStatus(performedByUserId, targetUserId, isActive) {
  if (performedByUserId === targetUserId) {
    const err = new Error('Cannot modify your own admin account');
    err.statusCode = 400;
    throw err;
  }
  const user = await prisma.user.update({
    where: { id: targetUserId },
    data: { isActive },
    select: userPublicSelect,
  });
  await createAuditLog({
    userId: performedByUserId,
    action: 'USER_STATUS_CHANGED',
    entityType: 'User',
    entityId: targetUserId,
    metadata: { isActive },
  });
  return user;
}

module.exports = {
  listUsers,
  createUser,
  getUserById,
  updateUser,
  updateRole,
  updateStatus,
};

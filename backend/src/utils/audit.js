const { prisma } = require('../config/db');

async function createAuditLog({ userId, action, entityType, entityId, metadata }) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId: entityId ? String(entityId) : null,
        metadata: metadata || null,
      },
    });
  } catch (err) {
    // Never let audit logging failure break the main request
    // eslint-disable-next-line no-console
    console.error('Audit log failed:', err.message);
  }
}

module.exports = { createAuditLog };

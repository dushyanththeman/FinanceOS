const { createAuditLog } = require('../utils/audit');

const permit =
  (...allowedRoles) =>
  async (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      if (req.user) {
        await createAuditLog({
          userId: req.user.id,
          action: 'FORBIDDEN_ATTEMPT',
          entityType: 'Endpoint',
          entityId: null,
          metadata: {
            method: req.method,
            path: req.originalUrl,
            userRole: req.user.role,
            requiredRoles: allowedRoles,
          },
        }).catch(() => {});
      }
      return res.status(403).json({
        success: false,
        error: 'Forbidden: insufficient permissions',
        requestId: req.id,
      });
    }
    next();
  };

module.exports = { permit };

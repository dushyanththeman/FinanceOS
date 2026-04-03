const express = require('express');
const { authenticate } = require('../../middleware/auth');
const { permit } = require('../../middleware/rbac');
const { getAuditLogs } = require('./audit.controller');

const router = express.Router();

/**
 * @swagger
 * /api/audit-logs:
 *   get:
 *     summary: Get audit logs (Admin only)
 *     tags: [Audit]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *       - in: query
 *         name: action
 *         schema: { type: string }
 *         description: Filter by action e.g. RECORD_CREATED
 *       - in: query
 *         name: entityType
 *         schema: { type: string }
 *         description: Filter by entityType e.g. FinancialRecord
 *       - in: query
 *         name: userId
 *         schema: { type: string }
 *         description: Filter by who performed the action
 *     responses:
 *       200:
 *         description: Paginated audit logs
 *       403:
 *         description: Forbidden
 */
router.get('/', authenticate, permit('ADMIN'), getAuditLogs);

module.exports = router;

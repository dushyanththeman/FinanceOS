const express = require('express');
const { authenticate } = require('../../middleware/auth');
const { permit } = require('../../middleware/rbac');
const { dashboardLimiter } = require('../../middleware/rateLimiter');
const ctrl = require('./dashboard.controller');

const router = express.Router();

router.use(authenticate);

router.post('/chat', dashboardLimiter, ctrl.chatWithAssistant);

router.use(permit('ANALYST', 'ADMIN'));

router.get('/summary', ctrl.summary);
router.get('/trends', ctrl.trends);
router.get('/ai-summary', dashboardLimiter, ctrl.aiSummary);

module.exports = router;

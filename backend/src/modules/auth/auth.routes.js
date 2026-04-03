const express = require('express');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { authLimiter } = require('../../middleware/rateLimiter');
const ctrl = require('./auth.controller');
const {
  registerSchema,
  loginSchema,
  refreshSchema,
  logoutSchema,
} = require('./auth.schema');

const router = express.Router();

router.post('/register', authLimiter, validate(registerSchema), ctrl.register);
router.post('/login', authLimiter, validate(loginSchema), ctrl.login);
router.post('/refresh', validate(refreshSchema), ctrl.refresh);
router.post('/logout', authenticate, validate(logoutSchema), ctrl.logout);
router.get('/me', authenticate, ctrl.me);

module.exports = router;

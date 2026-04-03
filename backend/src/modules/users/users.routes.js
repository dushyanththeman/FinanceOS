const express = require('express');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { permit } = require('../../middleware/rbac');
const { sensitiveWriteLimiter } = require('../../middleware/rateLimiter');
const ctrl = require('./users.controller');
const {
  createUserSchema,
  updateUserSchema,
  updateRoleSchema,
  updateStatusSchema,
} = require('./users.schema');

const router = express.Router();

router.use(authenticate);
router.use(permit('ADMIN'));

router.get('/', ctrl.list);
router.post('/', sensitiveWriteLimiter, validate(createUserSchema), ctrl.create);
router.get('/:id', ctrl.getOne);
router.patch('/:id', sensitiveWriteLimiter, validate(updateUserSchema), ctrl.update);
router.patch('/:id/role', sensitiveWriteLimiter, validate(updateRoleSchema), ctrl.updateRole);
router.patch('/:id/status', sensitiveWriteLimiter, validate(updateStatusSchema), ctrl.updateStatus);

module.exports = router;

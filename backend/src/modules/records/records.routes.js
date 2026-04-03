const express = require('express');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const { permit } = require('../../middleware/rbac');
const { sensitiveWriteLimiter } = require('../../middleware/rateLimiter');
const ctrl = require('./records.controller');
const { createRecordSchema, updateRecordSchema } = require('./records.schema');

const router = express.Router();

router.get('/', authenticate, ctrl.list);
router.get('/:id', authenticate, ctrl.getOne);
router.post(
  '/',
  sensitiveWriteLimiter,
  authenticate,
  permit('ANALYST', 'ADMIN'),
  validate(createRecordSchema),
  ctrl.create,
);
router.patch(
  '/:id',
  sensitiveWriteLimiter,
  authenticate,
  permit('ANALYST', 'ADMIN'),
  validate(updateRecordSchema),
  ctrl.update,
);
router.delete(
  '/:id',
  sensitiveWriteLimiter,
  authenticate,
  permit('ADMIN'),
  ctrl.remove,
);

module.exports = router;

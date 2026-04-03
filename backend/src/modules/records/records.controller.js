const { success, successPaginated } = require('../../utils/response');
const recordsService = require('./records.service');

async function list(req, res, next) {
  try {
    const { data, pagination } = await recordsService.listRecords(
      req.query,
      req.user.role,
      req.user.id,
    );
    return successPaginated(res, data, pagination);
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const record = await recordsService.getRecordById(
      req.params.id,
      req.user.role,
      req.user.id,
    );
    if (!record) {
      return res.status(404).json({ success: false, error: 'Record not found' });
    }
    return success(res, record, 'Record retrieved');
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const record = await recordsService.createRecord(req.user.id, req.body);
    return success(res, record, 'Record created', 201);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const record = await recordsService.updateRecord(
      req.user.id,
      req.user.role,
      req.params.id,
      req.body,
    );
    if (!record) {
      return res.status(404).json({ success: false, error: 'Record not found' });
    }
    return success(res, record, 'Record updated');
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const ok = await recordsService.softDelete(req.user.id, req.user.role, req.params.id);
    if (!ok) {
      return res.status(404).json({ success: false, error: 'Record not found' });
    }
    return success(res, { message: 'Record soft deleted' }, 'Record soft deleted');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  list,
  getOne,
  create,
  update,
  remove,
};

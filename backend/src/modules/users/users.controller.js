const { success, successPaginated } = require('../../utils/response');
const usersService = require('./users.service');

async function list(req, res, next) {
  try {
    const { data, pagination } = await usersService.listUsers(req.query);
    return successPaginated(res, data, pagination);
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const user = await usersService.createUser(req.user.id, req.body);
    return success(res, user, 'User created', 201);
  } catch (err) {
    next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const user = await usersService.getUserById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    return success(res, user, 'User retrieved');
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const user = await usersService.updateUser(req.params.id, req.body);
    return success(res, user, 'User updated');
  } catch (err) {
    next(err);
  }
}

async function updateRole(req, res, next) {
  try {
    const user = await usersService.updateRole(req.user.id, req.params.id, req.body.role);
    return success(res, user, 'Role updated');
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        error: err.message,
      });
    }
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const user = await usersService.updateStatus(req.user.id, req.params.id, req.body.isActive);
    return success(res, user, 'Status updated');
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        error: err.message,
      });
    }
    next(err);
  }
}

module.exports = {
  list,
  create,
  getOne,
  update,
  updateRole,
  updateStatus,
};

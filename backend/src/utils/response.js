function success(res, data, message = 'OK', status = 200) {
  return res.status(status).json({
    success: true,
    message,
    data,
  });
}

function successPaginated(res, data, pagination) {
  return res.status(200).json({
    success: true,
    data,
    pagination,
  });
}

function error(res, errMessage, status = 400, details) {
  const body = {
    success: false,
    error: errMessage,
  };
  if (details !== undefined) {
    body.details = details;
  }
  return res.status(status).json(body);
}

module.exports = {
  success,
  successPaginated,
  error,
};

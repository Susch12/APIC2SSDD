// Standard response envelope matching the documented API format
function success(res, data, message = 'OK', metadata = {}) {
  return res.status(200).json({
    status: 'success',
    data,
    message,
    metadata
  });
}

function processing(res, data, message = 'Processing', metadata = {}) {
  return res.status(202).json({
    status: 'processing',
    data,
    message,
    metadata
  });
}

function error(res, message, statusCode = 400, metadata = {}) {
  return res.status(statusCode).json({
    status: 'error',
    data: null,
    message,
    metadata
  });
}

function generateId(prefix = 'sum') {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substr(2, 9);
  return `${prefix}_${timestamp}${random}`;
}

module.exports = { success, processing, error, generateId };

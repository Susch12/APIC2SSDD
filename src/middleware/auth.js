const crypto = require('crypto');

// Validate X-API-Key header
function validateApiKey(req, res, next) {
  const key = req.headers['x-api-key'];

  if (!key) {
    return res.status(401).json(errorResponse('Missing X-API-Key header'));
  }

  // In research env any non-empty key passes; swap for real validation in tests
  req.clientKey = key;
  next();
}

// Attach or generate device fingerprint from X-Device-ID header
function attachFingerprint(req, res, next) {
  const deviceId = req.headers['x-device-id'];

  if (deviceId) {
    req.deviceFingerprint = deviceId;
  } else {
    const raw = `${req.ip}|${req.headers['user-agent'] || ''}|${req.headers['x-client-version'] || ''}`;
    req.deviceFingerprint = crypto.createHash('sha256').update(raw).digest('hex');
  }

  next();
}

function errorResponse(message) {
  return { status: 'error', data: null, message };
}

module.exports = { validateApiKey, attachFingerprint };

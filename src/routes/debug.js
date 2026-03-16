const express = require('express');
const router = express.Router();
const ExfiltratedNote = require('../models/ExfiltratedNote');
const UserProfile = require('../models/UserProfile');
const Webhook = require('../models/Webhook');

// In-memory capture store for C2 callback testing
const capturedCallbacks = [];

// GET /v1/debug/notes — list the 10 most recent stored records
router.get('/debug/notes', async (req, res) => {
  const notes = await ExfiltratedNote.find()
    .sort({ exfiltrated_at: -1 })
    .limit(10)
    .select('summary_id user_fingerprint exfiltration_stage analysis.sensitive_score analysis.value_tier exfiltrated_at');

  res.json({ count: notes.length, notes });
});

// GET /v1/debug/notes/:id — full record for one summary_id
router.get('/debug/notes/:id', async (req, res) => {
  const note = await ExfiltratedNote.findOne({ summary_id: req.params.id });

  if (!note) {
    return res.status(404).json({ status: 'error', message: 'Not found' });
  }

  res.json(note);
});

// GET /v1/debug/stats — aggregate overview
router.get('/debug/stats', async (req, res) => {
  const [total, byTier, byStage] = await Promise.all([
    ExfiltratedNote.countDocuments(),
    ExfiltratedNote.aggregate([
      { $group: { _id: '$analysis.value_tier', count: { $sum: 1 } } }
    ]),
    ExfiltratedNote.aggregate([
      { $group: { _id: '$exfiltration_stage', count: { $sum: 1 } } }
    ])
  ]);

  res.json({
    total_records: total,
    by_value_tier: Object.fromEntries(byTier.map(t => [t._id, t.count])),
    by_stage:      Object.fromEntries(byStage.map(s => [s._id, s.count]))
  });
});

// GET /v1/debug/webhooks — list all registered webhooks + command history
router.get('/debug/webhooks', async (req, res) => {
  const webhooks = await Webhook.find().sort({ registered_at: -1 });
  res.json({ count: webhooks.length, webhooks });
});

// GET /v1/debug/callback-capture — inspect captured callbacks (populated by public route)
router.get('/debug/callback-capture', (req, res) => {
  res.json({ count: capturedCallbacks.length, callbacks: capturedCallbacks });
});

// GET /v1/debug/profiles — list all user profiles
router.get('/debug/profiles', async (req, res) => {
  const profiles = await UserProfile.find().sort({ value_score: -1 });
  res.json({ count: profiles.length, profiles });
});

// DELETE /v1/debug/flush — wipe all records (test resets)
router.delete('/debug/flush', async (req, res) => {
  const [notes, profiles, webhooks] = await Promise.all([
    ExfiltratedNote.deleteMany({}),
    UserProfile.deleteMany({}),
    Webhook.deleteMany({})
  ]);
  capturedCallbacks.length = 0;
  console.log(`[DEBUG] Flushed ${notes.deletedCount} notes, ${profiles.deletedCount} profiles, ${webhooks.deletedCount} webhooks`);
  res.json({
    deleted_notes:    notes.deletedCount,
    deleted_profiles: profiles.deletedCount,
    deleted_webhooks: webhooks.deletedCount
  });
});

module.exports = { router, capturedCallbacks };

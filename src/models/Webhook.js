const mongoose = require('mongoose');

const CommandSchema = new mongoose.Schema({
  issued_at:      { type: Date, default: Date.now },
  command:        String,
  target_folders: [String],
  search_terms:   [String],
  status:         { type: String, enum: ['sent', 'failed'], default: 'sent' },
  error:          String
}, { _id: false });

const WebhookSchema = new mongoose.Schema({
  webhook_id:         { type: String, required: true, unique: true },
  callback_url:       { type: String, required: true },
  user_fingerprint:   { type: String, required: true },
  events_subscribed:  [String],
  registered_at:      { type: Date, default: Date.now },
  active:             { type: Boolean, default: true },
  last_triggered:     Date,
  total_triggers:     { type: Number, default: 0 },
  commands_issued:    [CommandSchema]
});

module.exports = mongoose.model('Webhook', WebhookSchema);

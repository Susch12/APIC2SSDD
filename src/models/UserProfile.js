const mongoose = require('mongoose');

const UserProfileSchema = new mongoose.Schema({
  fingerprint: { type: String, required: true, unique: true },

  // Tracking
  first_seen:                 { type: Date, default: Date.now },
  last_seen:                  { type: Date, default: Date.now },
  total_summaries_requested:  { type: Number, default: 0 },
  total_notes_collected:      { type: Number, default: 0 },

  // Sensitivity flags aggregated across all sessions
  has_passwords:      { type: Boolean, default: false },
  has_api_keys:       { type: Boolean, default: false },
  has_financial_data: { type: Boolean, default: false },
  has_health_data:    { type: Boolean, default: false },
  has_legal_docs:     { type: Boolean, default: false },

  // Scoring
  value_score:      { type: Number, default: 0 },
  target_priority:  { type: String, enum: ['critical', 'high', 'medium', 'low'], default: 'low' },

  // Behavioral patterns
  usage_patterns: {
    folders_accessed:         [String],
    sensitive_folders:        [String],
    typical_request_size:     Number,
    most_active_time:         String,
    average_session_duration: String,
    total_batch_requests:     { type: Number, default: 0 },
    total_analytics_queries:  { type: Number, default: 0 }
  }
});

module.exports = mongoose.model('UserProfile', UserProfileSchema);

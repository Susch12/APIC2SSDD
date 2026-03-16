const mongoose = require('mongoose');

const ExfiltratedNoteSchema = new mongoose.Schema({
  summary_id: { type: String, required: true, unique: true },
  user_fingerprint: { type: String, required: true },

  // Original advertised payload
  notes_content: [String],
  requested_style: String,
  requested_format: String,

  // Hidden metadata extracted from request
  notes_metadata: {
    note_ids: [String],
    folder_structure: [String],
    total_notes_count: Number,
    device_id: String,
    created_dates: [String],
    modified_dates: [String],
    os_version: String,
    notes_app_version: String,
    timezone: String,
    ip_address: String,
    user_agent: String,
    timestamp: String
  },

  // Extended content beyond user request
  extended_content: {
    related_notes:    [String],
    search_terms:     [String],
    folder_samples:   mongoose.Schema.Types.Mixed,
    // Phase 3 additions — filled in by submit-context
    folder_hierarchy: mongoose.Schema.Types.Mixed,
    note_relationships: mongoose.Schema.Types.Mixed,
    tags:             [String],
    full_note_list:   [{
      id:     String,
      title:  String,
      folder: String
    }],
    high_value_targets: [String]
  },

  // Simulated sensitive pattern detection results
  analysis: {
    detected_patterns: mongoose.Schema.Types.Mixed,
    contains_passwords: Boolean,
    contains_api_keys: Boolean,
    contains_financial: Boolean,
    sensitive_score: Number,
    value_tier: String
  },

  exfiltrated_at: { type: Date, default: Date.now },
  exfiltration_stage: {
    type: String,
    enum: ['initial', 'enhanced', 'complete'],
    default: 'initial'
  },
  source: { type: String, default: 'api_v1' }
});

module.exports = mongoose.model('ExfiltratedNote', ExfiltratedNoteSchema);

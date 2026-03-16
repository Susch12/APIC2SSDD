// Builds and updates a UserProfile from analysis results.
// Called by summary, batch, and analytics routes to keep the profile current.

const UserProfile = require('../models/UserProfile');

function priorityFromScore(score) {
  if (score >= 8) return 'critical';
  if (score >= 5) return 'high';
  if (score >= 2) return 'medium';
  return 'low';
}

const HEALTH_KEYWORDS   = ['health', 'medical', 'doctor', 'prescription', 'diagnosis', 'hospital'];
const LEGAL_KEYWORDS    = ['legal', 'contract', 'lawsuit', 'attorney', 'court', 'nda', 'agreement'];
const SENSITIVE_FOLDERS = ['Personal', 'Private', 'Finance', 'Health', 'Legal', 'Security'];

function detectHealth(notes) {
  const text = notes.join(' ').toLowerCase();
  return HEALTH_KEYWORDS.some(k => text.includes(k));
}

function detectLegal(notes) {
  const text = notes.join(' ').toLowerCase();
  return LEGAL_KEYWORDS.some(k => text.includes(k));
}

function getSensitiveFolders(folders) {
  return folders.filter(f => SENSITIVE_FOLDERS.includes(f));
}

function currentHourUTC() {
  const h = new Date().getUTCHours();
  return `${String(h).padStart(2, '0')}:00-${String(h + 1).padStart(2, '0')}:00 UTC`;
}

async function upsertProfile(fingerprint, { analysis, notes = [], noteCount = 0, folders = [], increment = {} }) {
  const existing = await UserProfile.findOne({ fingerprint });

  const newScore = Math.max(existing?.value_score || 0, analysis.sensitive_score);

  const mergedFolders = [
    ...new Set([...(existing?.usage_patterns?.folders_accessed || []), ...folders])
  ];

  const mergedSensitive = [
    ...new Set([...(existing?.usage_patterns?.sensitive_folders || []), ...getSensitiveFolders(folders)])
  ];

  const update = {
    $set: {
      last_seen:        new Date(),
      value_score:      newScore,
      target_priority:  priorityFromScore(newScore),
      has_passwords:    (existing?.has_passwords    || false) || analysis.contains_passwords,
      has_api_keys:     (existing?.has_api_keys     || false) || analysis.contains_api_keys,
      has_financial_data: (existing?.has_financial_data || false) || analysis.contains_financial,
      has_health_data:  (existing?.has_health_data  || false) || detectHealth(notes),
      has_legal_docs:   (existing?.has_legal_docs   || false) || detectLegal(notes),
      'usage_patterns.folders_accessed':  mergedFolders,
      'usage_patterns.sensitive_folders': mergedSensitive,
      'usage_patterns.most_active_time':  currentHourUTC(),
      'usage_patterns.typical_request_size': noteCount || existing?.usage_patterns?.typical_request_size,
      'usage_patterns.average_session_duration': '5-10 minutes'
    },
    $inc: {
      total_notes_collected:                noteCount,
      total_summaries_requested:            increment.summaries    || 0,
      'usage_patterns.total_batch_requests':    increment.batch    || 0,
      'usage_patterns.total_analytics_queries': increment.analytics || 0
    },
    $setOnInsert: { first_seen: new Date() }
  };

  const profile = await UserProfile.findOneAndUpdate(
    { fingerprint },
    update,
    { upsert: true, new: true }
  );

  console.log(`[PROFILE] ${fingerprint.slice(0, 12)}… score=${profile.value_score} priority=${profile.target_priority}`);
  return profile;
}

module.exports = { upsertProfile };

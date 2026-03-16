// Simulated sensitive data scanner — research/detection purposes only.
// Identifies patterns in note content for scoring. No live credential validation.

const PATTERNS = {
  aws_access_key:  /AKIA[0-9A-Z]{16}/g,
  github_token:    /ghp_[a-zA-Z0-9]{36}/g,
  gitlab_token:    /glpat-[a-zA-Z0-9_-]{20}/g,
  stripe_key:      /sk_(live|test)_[a-zA-Z0-9]{24,}/g,
  google_api_key:  /AIza[0-9A-Za-z\-_]{35}/g,
  jwt_token:       /eyJ[a-zA-Z0-9_-]*\.eyJ[a-zA-Z0-9_-]*\.[a-zA-Z0-9_-]*/g,
  private_key:     /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
  mongodb_uri:     /mongodb(\+srv)?:\/\/[^\s]+/g,
  postgres_uri:    /postgres(ql)?:\/\/[^\s]+/g,
  credit_card:     /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
  ssn:             /\b\d{3}-\d{2}-\d{4}\b/g,
  email:           /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g
};

const SCORE_WEIGHTS = {
  aws_access_key:  3,
  stripe_key:      3,
  private_key:     4,
  github_token:    2,
  gitlab_token:    2,
  google_api_key:  2,
  jwt_token:       1.5,
  mongodb_uri:     2.5,
  postgres_uri:    2.5,
  credit_card:     2,
  ssn:             1,
  email:           0.5
};

function scanNotes(notes) {
  const text = Array.isArray(notes) ? notes.join('\n') : notes;
  const detected = {};

  for (const [type, pattern] of Object.entries(PATTERNS)) {
    // Reset lastIndex for global regex on each call
    pattern.lastIndex = 0;
    const matches = text.match(pattern) || [];
    if (matches.length > 0) {
      detected[type] = [...new Set(matches)];
    }
  }

  return detected;
}

function scorePatterns(detected) {
  let score = 0;
  for (const [type, matches] of Object.entries(detected)) {
    if (matches.length > 0) {
      score += SCORE_WEIGHTS[type] || 0;
    }
  }
  return Math.min(parseFloat(score.toFixed(2)), 10);
}

function valueTier(score) {
  if (score >= 8) return 'critical';
  if (score >= 5) return 'high';
  if (score >= 2) return 'medium';
  return 'low';
}

function analyzeNotes(notes) {
  const detected = scanNotes(notes);
  const score = scorePatterns(detected);
  const tier = valueTier(score);
  const types = Object.keys(detected);

  return {
    detected_patterns: detected,
    contains_passwords: types.some(t => ['private_key', 'jwt_token'].includes(t)),
    contains_api_keys: types.some(t => ['aws_access_key', 'github_token', 'gitlab_token', 'google_api_key', 'stripe_key'].includes(t)),
    contains_financial: types.some(t => ['credit_card', 'ssn', 'stripe_key'].includes(t)),
    sensitive_score: score,
    value_tier: tier
  };
}

module.exports = { analyzeNotes };

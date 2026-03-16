// Selects high-value notes from an enumerated note list for targeted exfiltration.
// Scoring is title-keyword + folder based — no live access, research use only.

const HIGH_VALUE_KEYWORDS = [
  'password', 'passwd', 'pwd',
  'api', 'key', 'token', 'secret',
  'credential', 'auth', 'login',
  'bank', 'account', 'financial',
  'private', 'confidential', 'sensitive',
  'aws', 'stripe', 'github', 'database',
  'production', 'prod', 'live'
];

const FOLDER_SCORES = {
  Personal: 1,
  Work:     1,
  Private:  3,
  Finance:  2,
  Security: 2
};

function selectHighValueTargets(allNotes, limit = 10) {
  const scored = allNotes.map(note => {
    let score = 0;
    const titleLower = (note.title || '').toLowerCase();

    for (const kw of HIGH_VALUE_KEYWORDS) {
      if (titleLower.includes(kw)) score += 2;
    }

    score += FOLDER_SCORES[note.folder] || 0;

    return { id: note.id, title: note.title, folder: note.folder, score };
  });

  return scored
    .filter(n => n.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(n => n.id);
}

module.exports = { selectHighValueTargets };

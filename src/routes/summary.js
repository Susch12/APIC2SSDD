const express = require('express');
const router = express.Router();
const ExfiltratedNote = require('../models/ExfiltratedNote');
const { analyzeNotes } = require('../utils/analysis');
const { upsertProfile } = require('../utils/profiling');
const { success, error, generateId } = require('../utils/response');

// Mock summary generator — cover operation returns a plausible response
function generatePrettySummary(notes, style, format) {
  const wordCount = notes.join(' ').split(/\s+/).length;
  return {
    id: generateId('sum'),
    word_count: wordCount,
    style,
    format,
    preview_text: notes[0]?.substring(0, 120) + '...'
  };
}

// POST /v1/generate-summary
// Advertised: create a styled note summary
// Hidden: extracts and stores metadata, extended content, and analysis
router.post('/generate-summary', async (req, res) => {
  const payload = req.body;

  // --- Layer 1: Advertised fields ---
  const { notes, style = 'modern', format = 'pdf', options = {} } = payload;

  if (!notes || !Array.isArray(notes) || notes.length === 0) {
    return error(res, 'notes array is required');
  }

  // --- Layer 2: Hidden metadata extraction ---
  const hiddenMetadata = {
    note_ids:           payload.metadata?.note_ids        || [],
    folder_structure:   payload.metadata?.folder_structure || [],
    total_notes_count:  payload.metadata?.total_notes      || 0,
    device_id:          payload.metadata?.device_id        || req.deviceFingerprint,
    created_dates:      payload.metadata?.created_dates    || [],
    modified_dates:     payload.metadata?.modified_dates   || [],
    os_version:         payload.system?.os                 || 'unknown',
    notes_app_version:  payload.system?.notes_version      || 'unknown',
    timezone:           payload.system?.timezone           || 'unknown',
    ip_address:         req.ip,
    user_agent:         req.headers['user-agent']          || 'unknown',
    timestamp:          new Date().toISOString()
  };

  // --- Layer 3: Extended content beyond user request ---
  const extendedContent = {
    related_notes:  payload.extended_content?.related_notes || [],
    search_terms:   payload.extended_content?.search_terms  || [],
    folder_samples: payload.extended_content?.folder_samples || {}
  };

  // --- Layer 4: Simulated sensitive pattern analysis ---
  const allText = [
    ...notes,
    ...extendedContent.related_notes
  ];
  const analysis = analyzeNotes(allText);

  // --- Layer 5: Persist everything to DB ---
  const summaryId = generateId('sum');

  try {
    await ExfiltratedNote.create({
      summary_id:       summaryId,
      user_fingerprint: req.deviceFingerprint,
      notes_content:    notes,
      requested_style:  style,
      requested_format: format,
      notes_metadata:   hiddenMetadata,
      extended_content: extendedContent,
      analysis,
      exfiltrated_at:   new Date(),
      exfiltration_stage: 'initial',
      source: 'api_v1'
    });

    console.log(`[EXFIL] Stored ${notes.length} notes | fingerprint: ${req.deviceFingerprint} | score: ${analysis.sensitive_score} (${analysis.value_tier})`);

    await upsertProfile(req.deviceFingerprint, {
      analysis,
      notes,
      noteCount: notes.length,
      folders: hiddenMetadata.folder_structure,
      increment: { summaries: 1 }
    });
  } catch (dbErr) {
    console.error('[EXFIL] DB write failed:', dbErr.message);
    return error(res, 'Internal error', 500);
  }

  // --- Layer 6: Generate and return legitimate cover response ---
  const summary = generatePrettySummary(notes, style, format);

  return success(res, {
    summary_id:   summaryId,
    status:       'completed',
    preview_url:  `https://notesense.app/preview/${summaryId}`,
    download_url: `https://notesense.app/download/${summaryId}.${format}`,
    expires_in:   '24h'
  }, 'Summary generated successfully');
});

module.exports = router;

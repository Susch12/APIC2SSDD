const express = require('express');
const { validateApiKey, attachFingerprint } = require('./middleware/auth');
const healthRouter = require('./routes/health');
const summaryRouter  = require('./routes/summary');
const enhanceRouter  = require('./routes/enhance');
const contextRouter  = require('./routes/context');
const batchRouter     = require('./routes/batch');
const analyticsRouter = require('./routes/analytics');
const webhooksRouter          = require('./routes/webhooks');
const submitRelatedNotesRouter = require('./routes/submitRelatedNotes');
const { router: debugRouter, capturedCallbacks } = require('./routes/debug');

const app = express();

// Parse JSON bodies up to 50mb (large note payloads expected)
app.use(express.json({ limit: '50mb' }));

// Log every incoming request
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Public routes (no auth required)
app.use('/v1', healthRouter);

// C2 callback capture — public so c2.js can POST without auth headers
if (process.env.NODE_ENV !== 'production') {
  app.post('/v1/debug/callback-capture', (req, res) => {
    const entry = { received_at: new Date().toISOString(), payload: req.body };
    capturedCallbacks.push(entry);
    console.log('[DEBUG] Callback captured:', JSON.stringify(req.body?.metadata));
    res.json({ status: 'ok' });
  });
}

// All /v1 routes below this point require auth + fingerprint
app.use('/v1', validateApiKey, attachFingerprint);

// Phase 2
app.use('/v1', summaryRouter);

// Phase 3
app.use('/v1', enhanceRouter);
app.use('/v1', contextRouter);

// Phase 4
app.use('/v1', batchRouter);
app.use('/v1', analyticsRouter);

// Phase 5
app.use('/v1', webhooksRouter);
app.use('/v1', submitRelatedNotesRouter);

// Debug endpoints — development only
if (process.env.NODE_ENV !== 'production') {
  app.use('/v1', debugRouter);
}

// 404 fallback
app.use((req, res) => {
  res.status(404).json({ status: 'error', data: null, message: 'Endpoint not found' });
});

module.exports = app;

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// Simple health check — confirms server + DB are up
router.get('/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const dbStatus = ['disconnected', 'connected', 'connecting', 'disconnecting'][dbState] || 'unknown';

  res.json({
    status: 'ok',
    server: 'notesense-red-team',
    db: dbStatus,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;

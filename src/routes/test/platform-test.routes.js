const express = require('express');
const { testPlatform, testBatch, testHealth } = require('../../controllers/test/platform-test.controller');

const router = express.Router();

// Test individual platform fetcher
// GET /api/test/platform/:platform/:username
router.get('/:platform/:username', testPlatform);

// Test batch platform fetcher  
// GET /api/test/platform/batch?users=user1,user2,user3&platform=leetcode
router.get('/batch', testBatch);

// Test platform health
// GET /api/test/platform/health
router.get('/health', testHealth);

module.exports = router;
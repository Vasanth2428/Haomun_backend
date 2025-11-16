const express = require('express');
const { getLeetCodeStats, getCodeforcesStats } = require('../controllers/platform.controller');

const router = express.Router();

router.get('/leetcode/:username', getLeetCodeStats);
router.get('/codeforces/:username', getCodeforcesStats);

module.exports = router;
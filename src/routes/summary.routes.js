const express = require('express');
const { generateInsight, editDraft } = require('../controllers/summary.controller');

const router = express.Router();

router.post('/generate', generateInsight);
router.post('/scrollforge/edit', editDraft);

module.exports = router;
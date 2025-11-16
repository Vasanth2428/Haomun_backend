const express = require('express');
const { editDraft } = require('../controllers/summary.controller');

const router = express.Router();

router.post('/edit', editDraft);

module.exports = router;
const express = require('express');
const { createPDF } = require('../controllers/pdf.controller');

const router = express.Router();

router.get('/create', createPDF);
router.post('/create', createPDF);

module.exports = router;